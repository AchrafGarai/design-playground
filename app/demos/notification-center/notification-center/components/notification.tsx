// ONE CARD (layer 1)
// Shows a notification's title and a dismiss button. All it knows comes from useNotification(id).

import { useNotification } from "../hooks/use-notification";
import { XIcon } from "../icons";

/** One card in the list. Renders nothing once its notification is gone. */
export function NotificationCard({ id }: { id: string }) {
  // TODO: useNotification(id) from ../hooks/use-notification.
  // TODO: an <li> with the title and a dismiss button (XIcon from ../icons).
  const card = useNotification(id);
  if (!card.data) return null;
  return (
    <li data-nc-part="notification">
      {card.data.title}
      <button type="button" data-nc-part="dismiss" onClick={card.dismiss} aria-label="Dismiss">
        <XIcon />
      </button>
    </li>
  );
}
