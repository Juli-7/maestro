interface SimpleTableProps {
  headers: string[];
  rows: Array<Array<string | number>>;
}

export default function SimpleTable({ headers, rows }: SimpleTableProps) {
  return (
    <div className="mb-4 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full min-w-[28rem] text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/60">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-zinc-500"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              className="even:bg-zinc-50/60 dark:even:bg-zinc-800/30"
            >
              {row.map((cell, j) => (
                <td key={j} className="border-b border-zinc-100 px-4 py-2.5 align-top dark:border-zinc-800">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
