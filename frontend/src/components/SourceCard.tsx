import type { Source } from "../types";

interface Props {
  source: Source;
}

export function SourceCard({ source }: Props) {
  return (
    <div className="border border-gray-200 rounded-lg p-3 bg-gray-50 text-sm">
      <div className="flex justify-between items-center mb-1">
        <span className="font-medium text-blue-600">{source.filename}</span>
        <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
          {source.similarity}% match
        </span>
      </div>
      <p className="text-gray-600 text-xs leading-relaxed">{source.excerpt}</p>
    </div>
  );
}
