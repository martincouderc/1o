import { StatusBoard } from "@/components/status-board";

export default function HomePage() {
  return (
    <div className="flex h-[calc(100dvh-4.5rem)] min-h-0 flex-col overflow-hidden">
      <StatusBoard />
    </div>
  );
}
