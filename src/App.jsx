



import React, { useEffect, useState, useRef, useCallback } from 'react'


function generateMockMatches() {
  const teams = [
    ['India', 'Australia'],
    ['England', 'Pakistan'],
    ['Germany', 'Brazil'],
    ['Real Madrid', 'Barcelona'],
    ['Lakers', 'Heat'],
  ]
  return teams.map((t, i) => ({
    id: i + 1,
    competition: i % 2 === 0 ? 'International' : 'Club',
    teamA: t[0],
    teamB: t[1],
    scoreA: Math.floor(Math.random() * 5),
    scoreB: Math.floor(Math.random() * 5),
    status: 'LIVE',
    startTime: new Date().toISOString(),
  }))
}


async function fetchMatchesFromServer() {

  await new Promise((r) => setTimeout(r, 400))

  if (!window.__mockMatches) window.__mockMatches = generateMockMatches()
  
  window.__mockMatches = window.__mockMatches.map((m) => {
    const change = Math.random() > 0.7
    if (change) {
      const which = Math.random() > 0.5 ? 'scoreA' : 'scoreB'
      return { ...m, [which]: m[which] + (Math.random() > 0.5 ? 1 : 0) }
    }
    return m
  })
  return JSON.parse(JSON.stringify(window.__mockMatches))
}

export default function App() {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('all') 
  const [followed, setFollowed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('followedMatches') || '[]')
    } catch {
      return []
    }
  })
  const pollingRef = useRef(null)
  const updatingRef = useRef(false)

  const loadMatches = useCallback(async () => {
    try {
      updatingRef.current = true
      setLoading(true)
      const data = await fetchMatchesFromServer()
      setMatches(data)
    } catch (e) {
      console.error('Failed to load matches', e)
    } finally {
      setLoading(false)
      updatingRef.current = false
    }
  }, [])

  useEffect(() => {
    
    loadMatches()
    
    pollingRef.current = setInterval(loadMatches, 20000)
    return () => clearInterval(pollingRef.current)
  }, [loadMatches])

  useEffect(() => {
    localStorage.setItem('followedMatches', JSON.stringify(followed))
  }, [followed])

  const toggleFollow = (id) => {
    setFollowed((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const followedMatches = matches.filter((m) => followed.includes(m.id))

  return (
    <div className="app">
      <header className="header">
        <h1>Sports Match Hub</h1>
        <div className="tabs">
          <button
            className={activeTab === 'all' ? 'active' : ''}
            onClick={() => setActiveTab('all')}
          >
            All Matches
          </button>
          <button
            className={activeTab === 'followed' ? 'active' : ''}
            onClick={() => setActiveTab('followed')}
          >
            Followed ({followed.length})
          </button>
        </div>
      </header>

      <main>
        <div className="controls">
          <div className="status">
            {loading ? <span className="dot" /> : <span className="dot idle" />}
            <span className='date'>{loading ? 'Updating...' : 'Up to date'}</span>
          </div>
          <div>
            <button onClick={loadMatches} className="btn small">Refresh now</button>
          </div>
        </div>

        {activeTab === 'all' && (
          <MatchList
            matches={matches}
            followed={followed}
            onToggleFollow={toggleFollow}
          />
        )}

        {activeTab === 'followed' && (
          <MatchList
            matches={followedMatches}
            followed={followed}
            onToggleFollow={toggleFollow}
            highlightOnly
          />
        )}

        
      </main>
    </div>
  )
}

function MatchList({ matches, followed, onToggleFollow, highlightOnly = false }) {
  if (!matches || matches.length === 0) return <div className="empty">No matches right now.</div>

  return (
    <ul className="match-list">
      {matches.map((m) => (
        <li key={m.id} className={`match ${followed.includes(m.id) ? 'followed' : ''}`}>
          <div className="teams">
            <div className="team">
              <div className="name">{m.teamA}</div>
              <div className="score">{m.scoreA}</div>
            </div>
            <div className="vs">vs</div>
            <div className="team">
              <div className="name">{m.teamB}</div>
              <div className="score">{m.scoreB}</div>
            </div>
          </div>
          <div className="meta">
            <div className="comp">{m.competition}</div>
            <div className="controls">
              <button className="btn" onClick={() => onToggleFollow(m.id)}>
                {followed.includes(m.id) ? 'Unfollow' : 'Follow'}
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
