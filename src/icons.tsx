const paths = {
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20Z',
  x: 'M6 6l12 12M18 6L6 18',
  undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3',
  info: 'M12 11v6M12 7.200v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  back: 'M15 5l-7 7 7 7',
  pin: 'M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  phone: 'M6 4h3l1.500 4.500L8.500 10a12 12 0 0 0 5.500 5.500l1.500-2L20 15v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2Z',
  chat: 'M4 20l1.300-4A8 8 0 1 1 8.200 19L4 20ZM9 10.500h6M9 13.500h4',
  store: 'M4 10v9h16v-9M3 9.500L5 4h14l2 5.500a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM9.500 19v-5h5v5',
  clock: 'M12 7v5l3.500 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  bag: 'M5 8h14l1 12H4L5 8ZM8.500 8V7a3.500 3.500 0 0 1 7 0v1',
  down: 'M6 9l6 6 6-6',
  updown: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  check: 'M5 12.500l4.500 4.500L19 7.500',
};

export function Icon({ name, flip }: { name: keyof typeof paths; flip?: boolean }) {
  return (
    <svg class={flip ? 'icon flip' : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
