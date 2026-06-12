{activeTab === 'Analytics' && (
  <div className="analytics-panel">
    <h2>Weekly Emission Trend</h2>
    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Visualizing your last 7 days of footprint activity.</p>
    
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <BarChart data={history}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} />
          <Tooltip 
            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
            contentStyle={{ backgroundColor: '#dbdee5', borderColor: '#334155', borderRadius: '8px' }} 
          />
          <Bar dataKey="emissions" radius={[6, 6, 0, 0]}>
            {history.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.emissions > dailyBudget ? '#f87171' : '#4ade80'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
)}