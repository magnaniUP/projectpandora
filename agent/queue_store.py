import json
import os
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List


class OfflineQueueStore:
    """Local persistent JSON queue with bounded size and retention."""

    def __init__(
        self,
        queue_path: Path,
        max_items: int = 100,
        max_age_days: int = 7,
    ) -> None:
        self.queue_path = queue_path
        self.max_items = max_items
        self.max_age_days = max_age_days

    def _load(self) -> List[Dict[str, Any]]:
        if not self.queue_path.exists():
            return []
        try:
            with open(self.queue_path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            if isinstance(data, list):
                return self._prune(data)
        except Exception:
            pass
        return []

    def _prune(self, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        cutoff = datetime.now(timezone.utc) - timedelta(days=self.max_age_days)
        kept: List[Dict[str, Any]] = []
        for item in items:
            if not isinstance(item, dict) or "payload" not in item:
                continue
            queued_at_raw = item.get("queued_at")
            if isinstance(queued_at_raw, str):
                try:
                    queued_at = datetime.fromisoformat(queued_at_raw.replace("Z", "+00:00"))
                    if queued_at < cutoff:
                        continue
                except Exception:
                    pass
            kept.append(item)
        if len(kept) > self.max_items:
            kept = kept[-self.max_items :]
        return kept

    def _save(self, items: List[Dict[str, Any]]) -> None:
        self.queue_path.parent.mkdir(parents=True, exist_ok=True)
        pruned = self._prune(items)
        fd, tmp_name = tempfile.mkstemp(
            dir=str(self.queue_path.parent),
            prefix=".queue_",
            suffix=".tmp",
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(pruned, fh, ensure_ascii=False, indent=2)
            os.replace(tmp_name, self.queue_path)
        finally:
            if os.path.exists(tmp_name):
                os.unlink(tmp_name)

    def enqueue(self, payload: Dict[str, Any]) -> int:
        items = self._load()
        items.append(
            {
                "queued_at": datetime.now(timezone.utc).isoformat(),
                "attempts": 0,
                "payload": payload,
            }
        )
        self._save(items)
        return len(self._load())

    def list_items(self) -> List[Dict[str, Any]]:
        return self._load()

    def replace_all(self, items: List[Dict[str, Any]]) -> None:
        self._save(items)

    def count(self) -> int:
        return len(self._load())
