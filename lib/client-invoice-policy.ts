type Row = Record<string, unknown>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function row(value: unknown): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid invoice response");
  return value as Row;
}
function text(source: Row, key: string, required = false): string | null {
  const value = source[key];
  if (value == null && !required) return null;
  if (typeof value !== "string" || value.length > 30000 || (required && !value)) throw new Error("Invalid invoice text");
  return value;
}
function id(source: Row, key = "id"): string {
  const value = text(source, key, true)!;
  if (!uuid.test(value)) throw new Error("Invalid invoice reference");
  return value;
}
function money(source: Row, key: string, required = false): string | null {
  const value = text(source, key, required);
  if (value !== null && !/^(0|[1-9]\d{0,29})(\.\d{1,12})?$/.test(value)) throw new Error("Invalid invoice amount");
  return value;
}
function currency(source: Row) {
  const value = text(source, "currency", true)!;
  if (!/^[A-Z]{3}$/.test(value)) throw new Error("Invalid invoice currency");
  return value;
}
function date(source: Row, key: string, required = false) {
  const value = text(source, key, required);
  if (value !== null && !Number.isFinite(Date.parse(value))) throw new Error("Invalid invoice date");
  return value;
}
function header(value: unknown) {
  const source = row(value);
  const status = text(source, "status", true)!;
  if (["draft", "pending_approval"].includes(status.trim().toLowerCase())) throw new Error("Invoice has not been issued");
  return { id: id(source), invoice_number: text(source, "invoice_number", true)!, description: text(source, "description"),
    amount: money(source, "amount", true)!, total_amount: money(source, "total_amount"), currency: currency(source), status,
    issued_at: date(source, "issued_at", true)!, paid_at: date(source, "paid_at"), due_date: date(source, "due_date") };
}
function rows(value: unknown) {
  if (!Array.isArray(value) || value.length > 200) throw new Error("Invoice history unavailable");
  return value.map(row);
}
export function invoicePage(value: string | string[] | undefined) {
  const page = typeof value === "string" ? Number(value) : 1;
  return Number.isSafeInteger(page) && page>0 ? Math.min(page,10000) : 1;
}
export function formatInvoiceMoney(value: string | null, code: string | null) {
  if (value === null) return "—";
  const valid = money({ value }, "value", true)!;
  const [whole, fraction = ""] = valid.split(".");
  let cents = BigInt(whole)*BigInt(100) + BigInt((fraction+"00").slice(0,2));
  if (Number(fraction[2] ?? "0") >= 5) cents += BigInt(1);
  const decimals = String(cents % BigInt(100)).padStart(2,"0");
  return new Intl.NumberFormat("en-NG", {style:"currency",currency:code || "NGN",minimumFractionDigits:2,maximumFractionDigits:2})
    .formatToParts(cents/BigInt(100)).map(part=>part.type==="fraction"?decimals:part.value).join("");
}
export function invoiceAmountIsPositive(value: string | null) {
  return value !== null && /^(0|[1-9]\d{0,29})(\.\d{1,12})?$/.test(value) && /[1-9]/.test(value);
}
export function parseInvoiceList(value: unknown, page: number) {
  try {
    const source = row(value);
    if (!Array.isArray(source.invoices) || source.invoices.length>25 || typeof source.has_more!=="boolean" || source.page!==page) return null;
    return { invoices: source.invoices.map(header), hasMore: source.has_more, page };
  } catch { return null; }
}
export function parseInvoiceDetail(value: unknown, expectedId: string) {
  try {
    const source = row(value);
    if (source.invoice === null) return { ok: true as const, data: null };
    const invoice = row(source.invoice);
    const base = header(invoice);
    if (base.id!==expectedId) return { ok: false as const };
    const project = source.project === null ? null : { id: id(row(source.project)), title: text(row(source.project), "title", true)! };
    const items = rows(source.items).map(item => ({ id: id(item), description: text(item,"description",true)!, quantity: money(item,"quantity",true)!, unit_price: money(item,"unit_price",true)!, tax_amount: money(item,"tax_amount",true)!, line_total: money(item,"line_total",true)! }));
    const payments = rows(source.payments).map(payment => ({ id: id(payment), amount: money(payment,"amount",true)!, currency: currency(payment), status: text(payment,"status",true)!, paid_at: date(payment,"paid_at") }));
    const receipts = rows(source.receipts).map(receipt => ({ id: id(receipt), receipt_number: text(receipt,"receipt_number",true)!, amount: money(receipt,"amount",true)!, currency: currency(receipt), status: text(receipt,"status",true)!, issued_at: date(receipt,"issued_at",true)!, document_id: receipt.document_id == null ? null : id(receipt,"document_id") }));
    const milestones = rows(source.milestones).map(milestone => ({ id: id(milestone), title: text(milestone,"title",true)!, payment_amount: money(milestone,"payment_amount"), payment_due_date: date(milestone,"payment_due_date"), payment_status: text(milestone,"payment_status",true)! }));
    return { ok: true as const, data: { invoice: { ...base, subtotal: money(invoice,"subtotal"), discount_amount: money(invoice,"discount_amount",true)!, tax_amount: money(invoice,"tax_amount",true)!, notes: text(invoice,"notes"), payment_mode: text(invoice,"payment_mode",true)!, billing_name: text(invoice,"billing_name",true)!, billing_email: text(invoice,"billing_email"), billing_address: text(invoice,"billing_address"), document_id: invoice.document_id == null ? null : id(invoice,"document_id") },
      items, payments, receipts, milestones, project, paid_total: money(source,"paid_total",true)!, balance_due: money(source,"balance_due",true)! } };
  } catch { return { ok: false as const }; }
}
