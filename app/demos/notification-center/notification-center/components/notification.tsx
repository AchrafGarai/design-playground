import { useNotification } from "../hooks/use-notification";
import { ChevronIcon, XIcon } from "../icons";

/** One card in the list. Renders nothing once its notification is gone. */
export function NotificationCard({ id }: { id: string }) {
  // TODO: useNotification(id) from ../hooks/use-notification.
  // TODO: an <li> with the title and a dismiss button (XIcon from ../icons).
  const card = useNotification(id);
  if (!card.data) return null;
  return (
    <li data-nc-part="notification" {...card.itemProps} onKeyDown={card.onKeyDown}>
      <button
        type="button"
        data-nc-part="summary"
        aria-expanded={card.canExpand ? card.expanded : undefined}
        onClick={card.toggle}
      >
        {card.data.title}
      </button>

      <button type="button" data-nc-part="dismiss" onClick={card.dismiss} aria-label={card.labels.dismiss}>
        <XIcon />
      </button>
      {card.canExpand && (
        <button
          type="button"
          data-nc-part="toggle"
          onClick={card.toggle}
          aria-label={card.labels.expand}
          aria-expanded={card.expanded}
        >
          <ChevronIcon />
        </button>
      )}

      {card.data.description && (
        <p data-nc-part="description" ref={card.setDescriptionEl}>
          {card.data.description}
        </p>
      )}
    </li>
  );
}
