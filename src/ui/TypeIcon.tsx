import type { ReactNode } from 'react';
import { typeSolidFor } from './typeStyle';

function symbolFor(key: string): ReactNode {
  switch (key) {
    case 'grass':
      return (
        <>
          <path d="M5.2 19.5c1.7-4.5 3.4-8.8 5-13.2.5 4.2.5 8.8-.4 13.2Z" />
          <path d="M10.4 19.5c1.5-5.3 3-10 4.5-14.6.6 4.6.6 9.7-.3 14.6Z" />
          <path d="M15.3 19.5c1.1-3.3 2.1-6.5 3.2-9.6.5 3.1.5 6.4-.2 9.6Z" />
        </>
      );
    case 'fire':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12.4 3.4c2.4 2.8 5.2 5.4 5.2 9.4 0 3.7-2.6 6.8-6 6.8s-5.7-2.7-5.7-6c0-2.3 1.2-4.2 2.7-5.7.1 1.6.9 2.5 1.9 2.7-.7-2.7.2-5 1.9-7.2Zm-.6 14.4c1.3 0 2.3-1 2.3-2.3 0-1.2-.9-2.2-2.2-3.2-1.2 1-2.1 2-2.1 3.2 0 1.3.9 2.3 2 2.3Z"
        />
      );
    case 'water':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 3.4C9.1 7.6 6.2 11 6.2 14.3A5.8 5.8 0 0 0 12 20.1a5.8 5.8 0 0 0 5.8-5.8C17.8 11 14.9 7.6 12 3.4Zm-2.9 11.4c.5 1.8 2 2.8 3.9 2.5 1.2-.2 2.2-.9 2.7-2-.6 2.1-2.6 3.5-4.8 3.1-1.6-.3-2.7-1.7-1.8-3.6Z"
        />
      );
    case 'electric':
      return <path d="M13.6 3.4 6.5 13h4.8l-1.5 7.6 7.7-9.8h-4.7l.8-7.4Z" />;
    case 'flying':
      return (
        <path d="M19.8 5.6c-4.7.3-9.3 2.5-12.5 6.1 1.9-.4 3.7-.3 5.2.3-2.1.6-4.3 2-5.7 3.8 1.5-.3 3.1-.1 4.4.4-1.4.6-2.7 1.6-3.6 2.9 4-.4 7.7-2.4 9.9-5.8.8-1.3 1.7-4.5 2.3-7.7Z" />
      );
    case 'normal':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M7.8 5a2 2 0 0 1 1.9 1.4 6.8 6.8 0 0 1 4.6 0A2 2 0 0 1 18 7.5a2 2 0 0 1-.8 1.4 6.8 6.8 0 1 1-10.4 0A2 2 0 0 1 7.8 5ZM12 8.7a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"
        />
      );
    case 'ground':
      return (
        <>
          <path d="M12 9.4 4.4 13 12 16.5l7.6-3.5L12 9.4Z" />
          <path d="M5.4 15.8 12 19l6.6-3.2 1 .5L12 20l-7.6-3.7 1-.5Z" />
          <rect x="7.4" y="6.2" width="2.1" height="2.1" rx="0.4" />
          <rect x="13.5" y="4.5" width="2.2" height="2.2" rx="0.4" />
        </>
      );
    case 'rock':
      return (
        <>
          <path d="M8.5 4.4h7l4.1 4.2v6.8l-4.1 4.2h-7l-4.1-4.2V8.6l4.1-4.2Z" opacity="0.28" />
          <path d="M8.8 5.2h6.4l3.6 3.6v6.4l-3.6 3.6H8.8l-3.6-3.6V8.8l3.6-3.6Zm-1 2.2-1.8 1.9v5.4l1.8 1.9h8.4l1.8-1.9V9.3l-1.8-1.9H7.8Z" />
          <path d="M9.4 6.6h5.2l2.8 2.8v5.2l-2.8 2.8H9.4l-2.8-2.8V9.4l2.8-2.8Z" />
        </>
      );
    case 'psychic':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 3.8c1 1.6 2.1 2 3.9 1.8.4 1.8 1.2 2.6 3 3-.3 1.8.2 2.8 1.7 3.9-1.5 1-2 2.1-1.7 3.9-1.8.4-2.6 1.2-3 3-1.8-.2-2.9.2-3.9 1.8-1-1.6-2.1-2-3.9-1.8-.4-1.8-1.2-2.6-3-3 .3-1.8-.2-2.9-1.7-3.9 1.5-1.1 2-2.1 1.7-3.9 1.8-.4 2.6-1.2 3-3 1.8.2 2.9-.2 3.9-1.8Zm0 4.5a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4Z"
        />
      );
    case 'bug':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M9.4 5.8a2.8 2.8 0 0 1 5.2 0l-1 1.5h-3.2l-1-1.5Zm-3 5.2c0-2.4 1.6-3.9 3.8-4.2l1.2 5.4v7.2c-2.9-.4-5-2.8-5-6.1V11Zm11.2 0v2.3c0 3.3-2.1 5.7-5 6.1v-7.2l1.2-5.4c2.2.3 3.8 1.8 3.8 4.2Z"
        />
      );
    case 'poison':
      return (
        <>
          <ellipse cx="12" cy="17.2" rx="7.2" ry="2.6" />
          <circle cx="9.6" cy="8.8" r="2.7" />
          <circle cx="15.8" cy="11.4" r="1.6" />
          <circle cx="13.5" cy="15.8" r="1.5" />
        </>
      );
    case 'fighting':
      return (
        <>
          <path d="M5.6 9.8a1.4 1.4 0 0 1 2.8 0v2.1H5.6V9.8Zm3.2-2a1.4 1.4 0 0 1 2.8 0v4.1H8.8V7.8Zm3.2 0a1.4 1.4 0 0 1 2.8 0v4.1H12V7.8Zm3.2 1a1.4 1.4 0 0 1 2.8 0v3.1h-2.8V8.8Z" />
          <path d="M5.6 12.8h12.6v3.4c0 2-1.5 3.6-3.6 3.6H9.2c-2.1 0-3.6-1.6-3.6-3.6v-3.4Z" />
        </>
      );
    case 'ice':
      return (
        <>
          <path d="M12 6.8 16.5 9.4v5.2L12 17.2l-4.5-2.6V9.4L12 6.8Zm0 2.2-2.6 1.5v3L12 15l2.6-1.5v-3L12 9Z" />
          <path d="M12 3.2 13.8 5 12 6.8 10.2 5 12 3.2Zm0 14 1.8 1.8L12 20.8 10.2 19l1.8-1.8ZM4.4 7.6 6.8 8 6.4 10.4 4 10l.4-2.4Zm15.2 0 .4 2.4-2.4.4L17.2 8l2.4-.4Zm-15.2 8.8L4 14l2.4-.4.4 2.4-2.4.4Zm15.2 0-2.4-.4.4-2.4 2.4.4-.4 2.4Z" />
        </>
      );
    case 'ghost':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 4.6c-4 0-6.8 2.8-6.8 6.6 0 1.4-.9 2.5-1.6 3.3 1.2.4 2.4.1 3.3-.6.8 2.3 2.5 4.2 5.1 4.7 2.6-.5 4.3-2.4 5.1-4.7.9.7 2.1 1 3.3.6-.7-.8-1.6-1.9-1.6-3.3 0-3.8-2.8-6.6-6.8-6.6Zm-2.5 5.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"
        />
      );
    case 'dark':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M5.4 6.2c2.2 2 4.3 2.8 6.6 2.8s4.4-.8 6.6-2.8c.7 1.4 1 3 1 4.6 0 4.6-3.4 8-7.6 8s-7.6-3.4-7.6-8c0-1.6.3-3.2 1-4.6Zm6.6 4.4c-2.5 0-4.4 1.5-4.4 3.4s1.9 3.4 4.4 3.4 4.4-1.5 4.4-3.4-1.9-3.4-4.4-3.4Zm0 1.2c-.8 0-1.4 1-1.4 2.2s.6 2.2 1.4 2.2 1.4-1 1.4-2.2-.6-2.2-1.4-2.2Z"
        />
      );
    case 'steel':
      return (
        <>
          <path d="M6.2 6.8 11.4 4.6v6.8L5.4 12.2l.8-5.4Z" />
          <path d="m12.8 4.6 5.4 2.2.6 5.2-6-1.1V4.6Z" />
          <path d="m5.8 13.8 6-1.1 1 6.7-4.5-1.2-2.5-4.4Z" />
          <circle cx="15.8" cy="15.5" r="2.7" />
        </>
      );
    case 'dragon':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M6.6 5.8 9.2 9c.8-2.2 1.9-3.8 2.8-5 .9 1.2 2 2.8 2.8 5l2.6-3.2c1 2.7.9 5.5-.4 7.7L12 20.4 7 13.5c-1.3-2.2-1.4-5-.4-7.7Zm5.4 4.4-2 2.8 2 4 2-4-2-2.8Z"
        />
      );
    case 'fairy':
      return (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M7.8 5.6c2.1 0 3.7 1.7 4.2 4.1.5-2.4 2.1-4.1 4.2-4.1 2.2 0 3.8 1.6 3.8 3.6 0 1.7-1.1 3.1-2.6 3.6 1 .9 1.3 2.5.4 3.8-.9 1.2-2.5 1.3-3.7.3l.9 2.5h-6l.9-2.5c-1.2 1-2.8.9-3.7-.3-.9-1.3-.6-2.9.4-3.8C5.1 12.3 4 10.9 4 9.2c0-2 1.6-3.6 3.8-3.6Zm4.2 5.2a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Z"
        />
      );
    default:
      return <circle cx="12" cy="12" r="5.5" />;
  }
}

/** Icono oficial minimalista de cada uno de los 18 tipos Pokémon. */
export function TypeIcon({
  type,
  size = 16,
  framed = true,
}: {
  type: string;
  size?: number;
  framed?: boolean;
}) {
  const key = type.toLowerCase();
  const color = typeSolidFor(key);

  if (!framed) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="type-svg"
      >
        {symbolFor(key)}
      </svg>
    );
  }

  return (
    <span
      className="type-icon-box"
      style={{ backgroundColor: color, width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="#ffffff" width={Math.round(size * 0.78)} height={Math.round(size * 0.78)}>
        {symbolFor(key)}
      </svg>
    </span>
  );
}
