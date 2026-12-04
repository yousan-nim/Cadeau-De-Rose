import type { DashboardDay } from "@/modules/dashboard/schemas";
import { orderMoney } from "@/modules/orders/presentation";

type Series = {
  key: keyof Omit<DashboardDay, "date">;
  label: string;
  color: string;
};
const orderSeries: Series[] = [
  { key: "ordersCreated", label: "สร้างใหม่", color: "var(--ink)" },
  { key: "placedOrders", label: "สั่งซื้อแล้ว", color: "var(--success)" },
  { key: "cancelledOrders", label: "ยกเลิก", color: "var(--accent)" },
];
const financialSeries: Series[] = [
  { key: "paidAmount", label: "เงินรับ", color: "var(--success)" },
  { key: "refundedAmount", label: "เงินคืน", color: "var(--accent)" },
  { key: "netReceivedAmount", label: "รับสุทธิ", color: "var(--ink)" },
];
const dayLabel = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

export function DashboardChart({
  daily,
  financial = false,
}: {
  daily: DashboardDay[];
  financial?: boolean;
}) {
  const series = financial ? financialSeries : orderSeries;
  const values = daily.flatMap((day) =>
    series.flatMap(({ key }) =>
      day[key] === null ? [] : [day[key] as number],
    ),
  );
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const x = (index: number) =>
    85 + (daily.length <= 1 ? 235 : (index / (daily.length - 1)) * 470);
  const y = (value: number) => 180 - ((value - min) / (max - min)) * 155;
  const valueLabel = (value: number) =>
    financial ? orderMoney(value) : value.toLocaleString("th-TH");
  const title = financial ? "เงินรับและเงินคืนรายวัน" : "คำสั่งซื้อรายวัน";
  if (!daily.length || !values.length)
    return <p className="table-muted">ยังไม่มีข้อมูลสำหรับกราฟ</p>;
  return (
    <div className="dashboard-chart">
      <svg
        viewBox="0 0 580 220"
        role="img"
        aria-label={`${title} ตั้งแต่ ${daily[0]!.date} ถึง ${daily[daily.length - 1]!.date}`}
      >
        {[...new Set([max, 0, min])].map((tick) => (
          <g key={tick}>
            <line
              x1="85"
              x2="555"
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--line)"
            />
            <text
              x="77"
              y={y(tick) + 4}
              textAnchor="end"
              className="dashboard-chart-axis"
            >
              {valueLabel(tick)}
            </text>
          </g>
        ))}
        {series.map(({ key, label, color }, seriesIndex) => {
          let connect = false;
          const path = daily
            .map((day, index) => {
              const value = day[key];
              if (value === null) {
                connect = false;
                return "";
              }
              const segment = `${connect ? "L" : "M"}${x(index)},${y(value)}`;
              connect = true;
              return segment;
            })
            .join(" ");
          return (
            <g key={key}>
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeDasharray={
                  seriesIndex === 1
                    ? "5 3"
                    : seriesIndex === 2
                      ? "2 3"
                      : undefined
                }
              />
              {daily.map((day, index) =>
                day[key] === null ? null : (
                  <circle
                    key={day.date}
                    cx={x(index)}
                    cy={y(day[key] as number)}
                    r="3"
                    fill={color}
                  >
                    <title>
                      {day.date} · {label}: {valueLabel(day[key] as number)}
                    </title>
                  </circle>
                ),
              )}
            </g>
          );
        })}
        {[
          ...new Set([0, Math.floor((daily.length - 1) / 2), daily.length - 1]),
        ].map((index) => (
          <text
            key={index}
            x={x(index)}
            y="205"
            textAnchor="middle"
            className="dashboard-chart-axis"
          >
            {dayLabel(daily[index]!.date)}
          </text>
        ))}
      </svg>
      <div className="dashboard-chart-legend">
        {series.map((item) => (
          <span key={item.key}>
            <span
              className={`dashboard-legend-swatch dashboard-series-${item.key}`}
              aria-hidden="true"
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
