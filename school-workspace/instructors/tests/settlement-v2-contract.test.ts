import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(new URL("../sql/settlement-v2-cloud-c-handoff.sql", import.meta.url), "utf8");

describe("DESK-16 Cloud C settlement handoff", () => {
  it("keeps ownership, snapshots, audit, and paid components in normalized school data", () => {
    for (const contract of ["budget_periods", "instructors_v2", "monthly_settlements", "settlement_revisions", "school_id", "confirmed_by", "wages_paid_on", "insurance_paid_on", "previous_snapshot"]) expect(sql).toContain(contract);
    expect(sql).toContain("ON DELETE RESTRICT");
    expect(sql).toContain("FORCE ROW LEVEL SECURITY");
    expect(sql).toContain("lock_settlement_period_v2");
    expect(sql).toContain("ws_v2_instructor_read");
  });
  it("blocks inclusive overlap and makes replacement a single transaction", () => {
    expect(sql).toContain("daterange(contract_start,contract_end,'[]') WITH &&");
    expect(sql).toContain("pg_advisory_xact_lock");
    expect(sql).toContain("UPDATE workspace_instructor.instructors_v2 SET contract_end=p_end");
    expect(sql).toContain("current_row.budget_period_id");
  });
  it("migrates legacy rows idempotently without auto-confirming history", () => {
    expect(sql.match(/ON CONFLICT\(id\)DO NOTHING/g)).toHaveLength(3);
    expect(sql).toContain("desk16_migration_already_applied");
    const legacyProjection = sql.slice(sql.indexOf("-- Idempotent legacy projection"));
    expect(legacyProjection).not.toContain("INSERT INTO workspace_instructor.monthly_settlements");
    expect(sql).toContain("REVIEW ONLY: do not apply to an operating DB");
  });
});
