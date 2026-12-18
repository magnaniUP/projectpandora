import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

AGENT_DIR = Path(__file__).resolve().parent.parent
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from collectors.network_scanner import execute_discovery_job  # noqa: E402
from collectors.protocol_collectors import (  # noqa: E402
    collect_cloud_api,
    collect_external_inventory_api,
    collect_ssh,
    collect_virtualization_api,
    collect_winrm,
)


class ProtocolCollectorsTests(unittest.TestCase):
    def test_ssh_collector_parses_probe_output(self):
        fake_stdout = (
            "HOSTNAME=web-prod-01\n"
            "FQDN=web-prod-01.corp.local\n"
            "OS_NAME=Ubuntu\n"
            "OS_VERSION=22.04\n"
            "ARCH=x86_64\n"
            "CPU=Intel Xeon\n"
            "CPU_CORES=8\n"
            "RAM_KB=16777216\n"
            "MANUFACTURER=Dell Inc.\n"
            "MODEL=PowerEdge R640\n"
            "SERIAL=SN-SSH-01\n"
        )
        cfg = {"public": {"username": "ecmdb", "port": 22}, "secrets": {"privateKey": "KEY"}}
        with patch("shutil.which", return_value="/usr/bin/ssh"), patch(
            "subprocess.check_output", return_value=fake_stdout
        ):
            res = collect_ssh("10.0.0.5", cfg)

        self.assertIsNotNone(res)
        self.assertEqual(res["hostname"], "web-prod-01")
        self.assertEqual(res["serial_number"], "SN-SSH-01")
        self.assertEqual(res["hardware_data"]["cpu_cores"], 8)
        self.assertEqual(res["hardware_data"]["ram_gb"], 16.0)

    def test_winrm_collector_wsman_identify(self):
        wsman_xml = (
            b"<s:Envelope><s:Body><wsmid:IdentifyResponse>"
            b"<wsmid:ProductVendor>Microsoft Corporation</wsmid:ProductVendor>"
            b"<wsmid:ProductVersion>OS: 10.0.20348</wsmid:ProductVersion>"
            b"</wsmid:IdentifyResponse></s:Body></s:Envelope>"
        )
        cfg = {"public": {"username": "svc", "port": 5985, "useHttps": False}, "secrets": {"password": "pw"}}
        with patch("collectors.protocol_collectors._http_request", return_value=(200, {}, wsman_xml)):
            res = collect_winrm("10.0.0.20", cfg)

        self.assertIsNotNone(res)
        self.assertEqual(res["manufacturer"], "Microsoft Corporation")
        self.assertEqual(res["os_version"], "OS: 10.0.20348")

    def test_virtualization_proxmox_collector(self):
        payload = json.dumps({
            "data": [
                {"type": "qemu", "name": "vm-db-01", "node": "pve1", "maxcpu": 4, "maxmem": 8 * 1024 ** 3, "status": "running", "vmid": 101},
                {"type": "node", "node": "pve1", "maxcpu": 32, "maxmem": 64 * 1024 ** 3, "status": "online"},
            ]
        }).encode("utf-8")
        cfg = {
            "public": {"provider": "proxmox", "endpointUrl": "https://pve.local:8006", "username": "root@pam!tok"},
            "secrets": {"passwordOrToken": "secret-uuid"},
        }
        with patch("collectors.protocol_collectors._http_request", return_value=(200, {}, payload)):
            devices, warnings = collect_virtualization_api(cfg)

        self.assertEqual(warnings, [])
        self.assertEqual(len(devices), 2)
        self.assertEqual(devices[0]["hostname"], "vm-db-01")
        self.assertEqual(devices[0]["device_type"], "virtual_machine")
        self.assertEqual(devices[1]["device_type"], "server")

    def test_cloud_aws_ec2_collector(self):
        ec2_xml = (
            b'<?xml version="1.0" encoding="UTF-8"?>'
            b'<DescribeInstancesResponse xmlns="http://ec2.amazonaws.com/doc/2016-11-15/">'
            b"<reservationSet><item><instancesSet><item>"
            b"<instanceId>i-0abc12345</instanceId>"
            b"<instanceType>t3.medium</instanceType>"
            b"<privateIpAddress>172.31.10.5</privateIpAddress>"
            b"<platformDetails>Linux/UNIX</platformDetails>"
            b"<tagSet><item><key>Name</key><value>api-prod-ec2</value></item></tagSet>"
            b"</item></instancesSet></item></reservationSet></DescribeInstancesResponse>"
        )
        cfg = {
            "public": {"provider": "aws", "region": "us-east-1", "accessKeyId": "AKIAEXAMPLE"},
            "secrets": {"secretKeyOrToken": "SECRETKEY"},
        }
        with patch("collectors.protocol_collectors._http_request", return_value=(200, {}, ec2_xml)):
            devices, warnings = collect_cloud_api(cfg)

        self.assertEqual(warnings, [])
        self.assertEqual(len(devices), 1)
        self.assertEqual(devices[0]["hostname"], "api-prod-ec2")
        self.assertEqual(devices[0]["serial_number"], "i-0abc12345")
        self.assertEqual(devices[0]["ip_address"], "172.31.10.5")

    def test_external_inventory_api_collector_and_job_routing(self):
        ext_json = json.dumps({
            "devices": [
                {"hostname": "mdm-laptop-01", "ip_address": "10.20.1.50", "serial_number": "MDM-999", "device_type": "workstation"}
            ]
        }).encode("utf-8")
        job = {
            "method": "connector_api",
            "connector_type": "external_inventory_api",
            "connector_config": {
                "public": {"endpointUrl": "https://mdm.local/api/devices", "authType": "bearer"},
                "secrets": {"tokenOrPassword": "tok-123"},
            },
        }
        with patch("collectors.protocol_collectors._http_request", return_value=(200, {}, ext_json)):
            devices, warnings = execute_discovery_job(job)

        self.assertEqual(warnings, [])
        self.assertEqual(len(devices), 1)
        self.assertEqual(devices[0]["hostname"], "mdm-laptop-01")
        self.assertEqual(devices[0]["serial_number"], "MDM-999")


if __name__ == "__main__":
    unittest.main()
