export type NoticeState = { ok: boolean; text: string } | null;

export function Notice({ notice }: { notice: NoticeState }) {
  if (!notice) return null;
  return (
    <p
      role={notice.ok ? "status" : "alert"}
      className={`rounded-xl px-3.5 py-3 text-sm font-medium ${
        notice.ok ? "bg-ok-bg text-ok" : "bg-err-bg text-err"
      }`}
    >
      {notice.text}
    </p>
  );
}
