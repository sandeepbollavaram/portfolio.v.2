/** Keeps words with a hyphen together ("E-Cell", "1,300-year-old"), so that a line never ends after "E-" */
export const keep = (text: string) =>
  text.split(/([^\s-]+(?:-[^\s-]+)+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} style={{ whiteSpace: 'nowrap' }}>
        {part}
      </span>
    ) : (
      part
    ),
  )
