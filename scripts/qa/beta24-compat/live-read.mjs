// QA-controller only. Pass the normal Main-owned DesktopHostedRuntime.
export async function verifyBeta23Inventory(runtime, schoolId, expectedRole) {
  let stage = 'configuration';
  try {
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(schoolId ?? '') ||
        !['SCHOOL_ADMIN', 'HEALTH_TEACHER', 'HEALTH_ASSISTANT'].includes(expectedRole)) {
      return { verdict: 'FAIL', stage };
    }

    stage = 'connection';
    const status = await runtime.status();
    if (!status.connected || status.mode !== 'production') return { verdict: 'FAIL', stage };

    stage = 'membership';
    const now = Date.now();
    const active = status.access?.schools.some(member =>
      member.id === schoolId && member.role === expectedRole && member.status === 'active' &&
      Date.parse(member.from) <= now && (member.until === null || Date.parse(member.until) > now));
    if (!active) return { verdict: 'FAIL', stage };

    stage = 'select-school';
    await runtime.call('school', 'selectSchool', { school: schoolId });

    stage = 'inventory-read';
    const inventory = await runtime.call('inventory', 'refresh', { school: schoolId });
    if (inventory?.phase !== 'ready' || inventory.school_id !== schoolId ||
        !Array.isArray(inventory.items) || !Array.isArray(inventory.locations) ||
        !inventory.items.every(item => item?.school_id === schoolId)) {
      return { verdict: 'FAIL', stage };
    }

    return { verdict: 'PASS', membership: true, inventoryRead: true, schoolScope: true };
  } catch {
    return { verdict: 'FAIL', stage };
  }
}
