import type { ReactNode } from 'react'
import './PageHeader.css'

type Props = {
  kicker: string
  title: string
  copy?: string
  actions?: ReactNode
}

export function PageHeader({ kicker, title, copy, actions }: Props) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        <p className="section-kicker">{kicker}</p>
        <h1 className="section-title">{title}</h1>
        {copy && <p className="section-copy">{copy}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  )
}
