import sys
import unittest
from pathlib import Path

AGENT_DIR = Path(__file__).resolve().parents[1]
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from collectors.network_scanner import parse_targets, _infer_classification  # noqa: E402


class NetworkScannerTests(unittest.TestCase):
    def test_parse_cidr_and_ranges(self) -> None:
        hosts, warnings = parse_targets(["192.168.10.0/30", "10.0.0.1-10.0.0.3", "10.0.0.10-12"])
        self.assertEqual(
            hosts,
            ["192.168.10.1", "192.168.10.2", "10.0.0.1", "10.0.0.2", "10.0.0.3", "10.0.0.10", "10.0.0.11", "10.0.0.12"],
        )
        self.assertEqual(warnings, [])

    def test_parse_caps_large_subnet(self) -> None:
        hosts, warnings = parse_targets(["10.0.0.0/16"], max_hosts=32)
        self.assertEqual(len(hosts), 32)
        self.assertTrue(len(warnings) >= 1)

    def test_infer_classification(self) -> None:
        dtype, os_hint = _infer_classification("printer_scan", [9100, 80], {}, {})
        self.assertEqual(dtype, "printer")
        self.assertIsNone(os_hint)

        dtype2, os_hint2 = _infer_classification("server_scan", [22, 443], {}, {22: "SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13"})
        self.assertEqual(dtype2, "server")
        self.assertEqual(os_hint2, "Ubuntu Linux")


if __name__ == "__main__":
    unittest.main()
