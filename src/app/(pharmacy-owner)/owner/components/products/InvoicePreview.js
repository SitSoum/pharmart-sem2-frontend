import React from "react";
import { label, money } from "./invoiceFormat";

// =========================
// SAFE DATE FORMATTER
// =========================
const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-GB", {
        timeZone: "Asia/Phnom_Penh",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "N/A";

// =========================
// PREVIEW COMPONENT
// =========================
export default function InvoicePreview({ order }) {
  const items = order?.items || [];

  const total =
    Number(order?.amount || 0) +
    Number(order?.delivery_fee || 0);

  return (
    <div style={styles.page}>
      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>pharmart</h1>

          <p style={styles.muted}>
            Pharmacy: {order?.pharmacy?.name || order?.pharmacy}
          </p>

          {order?.pharmacy?.address && (
            <p style={styles.muted}>{order.pharmacy.address}</p>
          )}

          {order?.pharmacy?.phone && (
            <p style={styles.muted}>{order.pharmacy.phone}</p>
          )}
        </div>

        <div style={{ textAlign: "right" }}>
          <h2>INVOICE</h2>

          <p style={styles.muted}>Order ID: {order?.id}</p>
          <p style={styles.muted}>Order No#: {order?.order_number}</p>

          <p style={styles.muted}>
            Order Created: {formatDate(order?.created_at)}
          </p>

          <p style={styles.muted}>
            Invoice Created: {formatDate(order?.invoice_created_at)}
          </p>

          <p style={styles.muted}>Status: {label(order?.status)}</p>
        </div>
      </div>

      {/* CUSTOMER */}
      <div style={styles.section}>
        <h3>BILL TO</h3>
        <p>{order?.customer?.name}</p>
        <p style={styles.muted}>{order?.customer?.email}</p>
        <p style={styles.muted}>{order?.customer?.phone}</p>
      </div>

      {/* PAYMENT */}
      <div style={styles.section}>
        <h3>PAYMENT</h3>
        <p style={styles.muted}>
          Method: {label(order?.payment_method)}
        </p>
        <p style={styles.muted}>
          Status: {label(order?.payment_status)}
        </p>
      </div>

      {/* ITEMS TABLE */}
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={{ ...styles.th, ...styles.col1 }}>Item</th>
            <th style={{ ...styles.th, ...styles.col2 }}>Qty</th>
            <th style={{ ...styles.th, ...styles.col3 }}>Price</th>
            <th style={{ ...styles.th, ...styles.col4 }}>Total</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item, i) => (
            <tr key={i}>
              <td style={{ ...styles.td, ...styles.col1 }}>{item.name}</td>
              <td style={{ ...styles.td, ...styles.col2 }}>{item.quantity}</td>
              <td style={{ ...styles.td, ...styles.col3 }}>{money(item.unit_price)}</td>
              <td style={{ ...styles.td, ...styles.col4 }}>
                {money(item.line_total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* TOTALS */}
      <div style={styles.totalBox}>
        <div style={styles.row}>
          <span>Subtotal</span>
          <span>{money(order?.amount)}</span>
        </div>

        <div style={styles.row}>
          <span>Shipping</span>
          <span>{money(order?.delivery_fee)}</span>
        </div>

        <div style={{ ...styles.row, fontWeight: "bold" }}>
          <span>Total</span>
          <span>{money(total)}</span>
        </div>
      </div>

      {/* TIMELINE */}
      <div style={{ marginTop: 20 }}>
        <h3>ORDER TIMELINE</h3>

        <p style={styles.muted}>
          Confirmed: {formatDate(order?.history?.confirmed_at)}
        </p>

        <p style={styles.muted}>
          Ready: {formatDate(order?.history?.ready_at)}
        </p>

        <p style={styles.muted}>
          Completed: {formatDate(order?.history?.completed_at)}
        </p>
      </div>

      {/* FOOTER */}
      <div style={styles.footer}>
        <p>Thank you for your purchase via pharmart.</p>
      </div>
    </div>
  );
}

// =========================
// SIMPLE INLINE STYLES
// =========================
const styles = {
  page: {
    padding: "30px",
    fontFamily: "Arial, sans-serif",
    color: "#111827",
    maxWidth: "900px",
    margin: "0 auto",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "20px",
  },

  title: {
    fontSize: "24px",
    color: "#EC4899",
    margin: 0,
  },

  section: {
    marginBottom: "15px",
  },

  muted: {
    color: "#6B7280",
    margin: "2px 0",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "10px",
  },

  // Same column widths as the PDF: text on the left, the count centered, money on the right.
  th: { padding: "8px 0", borderBottom: "1px solid #E5E7EB", fontWeight: "bold" },
  td: { padding: "8px 0", borderBottom: "1px solid #F3F4F6" },
  col1: { width: "40%", textAlign: "left" },
  col2: { width: "15%", textAlign: "center" },
  col3: { width: "20%", textAlign: "right" },
  col4: { width: "25%", textAlign: "right" },

  row: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "5px",
  },

  totalBox: {
    marginTop: "20px",
    // Spans the Price and Total columns, so the amounts end under the Total column.
    width: "45%",
    marginLeft: "auto",
  },

  footer: {
    marginTop: "30px",
    textAlign: "center",
    color: "#6B7280",
  },
};