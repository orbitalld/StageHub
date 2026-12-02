CREATE TABLE finance_funds (
 id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
 event_id INTEGER REFERENCES events(id) ON DELETE SET NULL, name TEXT NOT NULL, category TEXT NOT NULL,
 budget INTEGER NOT NULL CHECK(budget>0), notes TEXT, status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL, creator_name TEXT NOT NULL, created_at TEXT NOT NULL,
 closed_at TEXT, closed_by TEXT
);
ALTER TABLE expenses ADD COLUMN fund_id INTEGER REFERENCES finance_funds(id) ON DELETE RESTRICT;
ALTER TABLE expenses ADD COLUMN fund_actor_key TEXT;
CREATE INDEX idx_finance_funds_company ON finance_funds(company_id,status,id);
CREATE INDEX idx_expenses_fund ON expenses(fund_id,status);
