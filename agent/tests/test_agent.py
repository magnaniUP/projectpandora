import sys
import tempfile
import unittest
from pathlib import Path

AGENT_DIR = Path(__file__).resolve().parents[1]
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from collectors.common import collect_inventory  # noqa: E402
from queue_store import OfflineQueueStore  # noqa: E402


class AgentTestSuite(unittest.TestCase):
    def test_collect_inventory_real_host_shape(self) -> None:
        payload = collect_inventory(
            agent_identifier="test-agent-01",
            collect_hardware=True,
            collect_network=True,
            collect_software=True,
        )
        self.assertTrue(payload["hostname"])
        self.assertTrue(payload["idempotency_key"])
        self.assertIn("os", payload)
        self.assertIn("name", payload["os"])
        self.assertIn("hardware", payload)
        self.assertIn("network", payload)
        self.assertIsInstance(payload["software"], list)
        if payload["hardware"].get("cpu_cores") is not None:
            self.assertGreaterEqual(payload["hardware"]["cpu_cores"], 1)

    def test_offline_queue_persistence_and_cap(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            q_path = Path(tmp) / "queue.json"
            store = OfflineQueueStore(q_path, max_items=3, max_age_days=7)
            for i in range(5):
                store.enqueue({"seq": i})
            items = store.list_items()
            self.assertEqual(len(items), 3)
            self.assertEqual([it["payload"]["seq"] for it in items], [2, 3, 4])

            store.replace_all([])
            self.assertEqual(store.count(), 0)


if __name__ == "__main__":
    unittest.main()
