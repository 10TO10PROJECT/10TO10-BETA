import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

interface VerificationStats {
  pending: number;
  approved: number;
  rejected: number;
}

interface VerificationChartProps {
  stats: VerificationStats;
}

// 앱 팔레트: yellow · green2 · error
const COLORS = {
  pending: "#F4BE37",
  approved: "#4CCFB2",
  rejected: "#EF4444",
};

const VerificationChart = ({ stats }: VerificationChartProps) => {
  const data = [
    { name: "대기중", value: stats.pending, color: COLORS.pending },
    { name: "승인됨", value: stats.approved, color: COLORS.approved },
    { name: "거절됨", value: stats.rejected, color: COLORS.rejected },
  ].filter(item => item.value > 0);

  const total = stats.pending + stats.approved + stats.rejected;

  if (total === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-body-md text-app-gray-500">
        데이터가 없습니다
      </div>
    );
  }

  return (
    <div className="h-[200px] text-body-sm">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => [`${value}건`, ""]}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #ECEEF0",
              borderRadius: "8px",
              boxShadow: "none",
              fontSize: "12px",
              color: "#242628",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default VerificationChart;
