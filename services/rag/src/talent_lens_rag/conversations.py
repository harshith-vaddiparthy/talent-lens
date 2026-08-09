from __future__ import annotations

import os
import shutil
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID, uuid4

from pydantic import ValidationError

from talent_lens_rag.models import ConversationRecord, ProviderName


CONVERSATION_TTL = timedelta(hours=24)


class ConversationRepository:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir.expanduser().resolve()
        self.conversations_dir = self.data_dir / "conversations"

    def create(self, provider: ProviderName) -> ConversationRecord:
        now = datetime.now(UTC)
        record = ConversationRecord(
            id=uuid4(),
            provider=provider,
            createdAt=now,
            expiresAt=now + CONVERSATION_TTL,
        )
        conversation_dir = self._conversation_dir(record.id)
        self.conversations_dir.mkdir(
            parents=True, exist_ok=True, mode=0o700
        )
        os.chmod(self.conversations_dir, 0o700)
        conversation_dir.mkdir(exist_ok=False, mode=0o700)
        self._write_metadata(conversation_dir, record)
        return record

    def get(self, conversation_id: UUID | str) -> ConversationRecord | None:
        conversation_dir = self._conversation_dir(conversation_id)
        if conversation_dir.is_symlink():
            return None
        metadata_path = conversation_dir / "metadata.json"
        if not metadata_path.is_file():
            return None

        try:
            record = ConversationRecord.model_validate_json(
                metadata_path.read_text(encoding="utf-8")
            )
        except (OSError, ValidationError, ValueError):
            return None

        if record.expires_at <= datetime.now(UTC):
            self.delete(record.id)
            return None
        return record

    def delete(self, conversation_id: UUID | str) -> None:
        conversation_dir = self._conversation_dir(conversation_id)
        if conversation_dir.is_symlink():
            conversation_dir.unlink(missing_ok=True)
            return
        if conversation_dir.is_dir():
            try:
                shutil.rmtree(conversation_dir)
            except FileNotFoundError:
                pass

    def directory_for(self, conversation_id: UUID | str) -> Path:
        return self._conversation_dir(conversation_id)

    def cleanup_expired(
        self,
        *,
        now: datetime | None = None,
        before_delete: Callable[[UUID], None] | None = None,
    ) -> int:
        if not self.conversations_dir.is_dir():
            return 0

        cleanup_time = now or datetime.now(UTC)
        deleted = 0
        for child in self.conversations_dir.iterdir():
            if child.is_symlink() or not child.is_dir():
                continue
            try:
                conversation_id = self._validated_uuid(child.name)
            except ValueError:
                continue

            metadata_path = child / "metadata.json"
            try:
                record = ConversationRecord.model_validate_json(
                    metadata_path.read_text(encoding="utf-8")
                )
            except (OSError, ValidationError, ValueError):
                continue

            if record.id != conversation_id:
                continue
            if record.expires_at <= cleanup_time:
                if before_delete is not None:
                    before_delete(conversation_id)
                self.delete(conversation_id)
                deleted += 1
        return deleted

    def _conversation_dir(self, conversation_id: UUID | str) -> Path:
        validated_id = self._validated_uuid(conversation_id)
        directory = self.conversations_dir / str(validated_id)
        if directory.parent != self.conversations_dir:
            raise ValueError("Conversation path is outside the data directory.")
        return directory

    @staticmethod
    def _validated_uuid(conversation_id: UUID | str) -> UUID:
        if isinstance(conversation_id, UUID):
            return conversation_id

        raw_id = str(conversation_id)
        parsed_id = UUID(raw_id)
        if raw_id.lower() != str(parsed_id):
            raise ValueError("Conversation IDs must use canonical UUID format.")
        return parsed_id

    @staticmethod
    def _write_metadata(
        conversation_dir: Path, record: ConversationRecord
    ) -> None:
        metadata_path = conversation_dir / "metadata.json"
        temporary_path = conversation_dir / ".metadata.json.tmp"
        try:
            temporary_path.write_text(
                record.model_dump_json(by_alias=True, indent=2),
                encoding="utf-8",
            )
            os.chmod(temporary_path, 0o600)
            os.replace(temporary_path, metadata_path)
        except Exception:
            temporary_path.unlink(missing_ok=True)
            shutil.rmtree(conversation_dir, ignore_errors=True)
            raise
