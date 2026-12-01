// ONE CARD (layer 1)
// Shows a notification's title and a dismiss button. All it knows comes from useNotification(id).

import { useNotification } from "../hooks/use-notification";
import { ChevronIcon, XIcon } from "../icons";

/** One card in the list. Renders nothing once its notification is gone. */
export function NotificationCard({ id }: { id: string }) {
  // TODO: useNotification(id) from ../hooks/use-notification.
  // TODO: an <li> with the title and a dismiss button (XIcon from ../icons).
  const card = useNotification(id);
  if (!card.data) return null;
  return (
    <li data-nc-part="notification">
      <button type="button" data-nc-part="summary" aria-expanded={card.expanded} onClick={card.toggle}>
        {card.data.title}
      </button>

      <button type="button" data-nc-part="dismiss" onClick={card.dismiss} aria-label="Dismiss">
        <XIcon />
      </button>
      {card.data.description && (
        <button
          type="button"
          data-nc-part="toggle"
          onClick={card.toggle}
          aria-label="show more"
          aria-expanded={card.expanded}
        >
          <ChevronIcon />
        </button>
      )}

      {card.expanded && <p data-nc-part="description">{card.data.description}</p>}
    </li>
  );
}
