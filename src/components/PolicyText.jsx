import React from 'react'
import { parsePolicy, splitBold } from '@/lib/policies'

function Inline({ text }) {
  return splitBold(text).map((part, index) =>
    part.bold ? (
      <strong key={index} className="font-semibold text-brand">
        {part.text}
      </strong>
    ) : (
      <React.Fragment key={index}>{part.text}</React.Fragment>
    )
  )
}

// Texto de política no formato do painel (## seção, ### subtítulo, - item).
export default function PolicyText({ content, className = '' }) {
  const blocks = parsePolicy(content)

  return (
    <div className={`space-y-3 leading-relaxed text-gray-700 ${className}`}>
      {blocks.map((block, index) => {
        if (block.type === 'h2') {
          return (
            <h2
              key={index}
              className="pt-4 font-heading text-lg font-bold text-brand first:pt-0"
            >
              <Inline text={block.text} />
            </h2>
          )
        }

        if (block.type === 'h3') {
          return (
            <h3 key={index} className="pt-1 font-semibold text-brand">
              <Inline text={block.text} />
            </h3>
          )
        }

        if (block.type === 'ul') {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-gray-400">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <Inline text={item} />
                </li>
              ))}
            </ul>
          )
        }

        return (
          <p key={index}>
            <Inline text={block.text} />
          </p>
        )
      })}
    </div>
  )
}
