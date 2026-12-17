import { useState } from 'react'
import { ShareIcon } from './Icons'

export function ShareButton({ className = 'btn-lime w-full' }: { className?: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const data = { title: "Where's Akash?", text: 'Your guess is as good as mine. Here’s where I’ll be:', url: window.location.origin }
    try {
      if (navigator.share) return await navigator.share(data)
      await navigator.clipboard.writeText(data.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* user cancelled */
    }
  }
  return (
    <button onClick={share} className={className}>
      <ShareIcon /> {copied ? 'Link copied!' : 'Share profile'}
    </button>
  )
}
