import { Inbox } from "@/components/Inbox";

export default function ConversationPage({ params }: { params: { id: string } }) {
  return <Inbox activeId={Number(params.id)} />;
}
