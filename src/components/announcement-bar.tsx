export function AnnouncementBar({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div className="bg-ink text-white">
      <div className="container-page flex items-center justify-center gap-8 overflow-hidden py-2 text-xs font-semibold sm:text-sm">
        {messages.slice(0, 3).map((m, i) => (
          <span key={m} className={i === 1 ? "hidden md:inline" : i === 2 ? "hidden lg:inline" : ""}>
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}
