CREATE TABLE finance_access (
 company_id INTEGER NOT NULL, user_id INTEGER NOT NULL, finance_role TEXT NOT NULL CHECK(finance_role IN ('submit','manage')),
 PRIMARY KEY(company_id,user_id), FOREIGN KEY(company_id,user_id) REFERENCES company_members(company_id,user_id) ON DELETE CASCADE
);
CREATE TABLE expenses (
 id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
 event_id INTEGER REFERENCES events(id) ON DELETE SET NULL, created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 submitted_by TEXT NOT NULL, merchant TEXT NOT NULL, rut TEXT, document_type TEXT NOT NULL CHECK(document_type IN ('boleta','voucher','factura','other')),
 folio TEXT, operation TEXT, "authorization" TEXT, payment TEXT, purchase_date TEXT NOT NULL, purchase_time TEXT, amount INTEGER NOT NULL CHECK(amount>0),
 category TEXT NOT NULL, notes TEXT, receipt TEXT NOT NULL UNIQUE, receipt_hash TEXT NOT NULL, document_key TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','reimbursed')),
 verification TEXT NOT NULL DEFAULT 'pending' CHECK(verification IN ('pending','matched','not_matched','unavailable')),
 verification_source TEXT, verification_note TEXT, verified_by TEXT, verified_at TEXT, review_note TEXT, reviewed_by TEXT,
 updated_at TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(company_id,receipt_hash), UNIQUE(company_id,document_key)
);
CREATE INDEX idx_expenses_company_date ON expenses(company_id,purchase_date,id);
CREATE INDEX idx_expenses_creator ON expenses(company_id,created_by,purchase_date);
CREATE TABLE finance_history (
 id INTEGER PRIMARY KEY, expense_id INTEGER NOT NULL REFERENCES expenses(id) ON DELETE RESTRICT,
 actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL, actor TEXT NOT NULL, action TEXT NOT NULL, details TEXT, at TEXT NOT NULL
);
