import './ModelExplainer.css'

type Props = {
  model: { name: string; description: string }
  nSims: number
  embedded?: boolean
}

export function ModelExplainer({ model, nSims, embedded }: Props) {
  return (
    <section className={`model-explainer ${embedded ? '' : 'section'}`}>
      {!embedded ? (
        <>
          <p className="section-kicker">Method</p>
          <h2 className="section-title">{model.name}</h2>
          <p className="section-copy">{model.description}</p>
        </>
      ) : (
        <>
          <p className="section-kicker" style={{ marginTop: '2.5rem' }}>
            Method
          </p>
          <h2 className="section-title">{model.name}</h2>
          <p className="section-copy">{model.description}</p>
        </>
      )}

      <div className="method-steps">
        <div>
          <span>01</span>
          <h3>Elo + host edge</h3>
          <p>National strength from Elo, with a home boost for USA, Mexico, and Canada.</p>
        </div>
        <div>
          <span>02</span>
          <h3>Player modifiers</h3>
          <p>Key-player ratings, xG, and goal threat nudge each side’s attack and defense.</p>
        </div>
        <div>
          <span>03</span>
          <h3>Poisson scores</h3>
          <p>Match goals are drawn from independent Poisson distributions given expected λ.</p>
        </div>
        <div>
          <span>04</span>
          <h3>{nSims.toLocaleString()} runs</h3>
          <p>Monte Carlo locks finished FIFA ties and replays only what is still open.</p>
        </div>
      </div>
    </section>
  )
}
