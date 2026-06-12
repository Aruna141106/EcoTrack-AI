export default function Card({ title, value, color }) {
  return (
    <div style={styles.box}>

  <h2>Weekly Emission Analytics</h2>

  <ResponsiveContainer width="100%" height={300}>

    <LineChart data={data}>

      <CartesianGrid strokeDasharray="3 3" />

      <XAxis dataKey="day" />

      <YAxis />

      <Tooltip />

      <Line
        type="monotone"
        dataKey="emission"
        stroke="green"
      />

    </LineChart>

  </ResponsiveContainer>

</div>
  );
}

const styles = {
  card: {
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    width: "200px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)"
  }
};