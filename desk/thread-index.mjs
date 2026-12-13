// Internal read-only index over normalized metadata from a trusted, scoped reader.
// Never authorizes a reply. A connected graph cannot prove provider completeness.
export function indexSnapshot(rows, totals) {
  const byId = new Map(), byKey = new Map(), children = new Map(), counts = new Map();
  const check = ok => { if (!ok) throw Error('inconsistent snapshot'); };
  check(Array.isArray(rows) && totals instanceof Map && totals.size >= 8 && totals.size <= 40);
  for (const folder of ['INBOX','INBOX.Sent','INBOX.Trash','INBOX.Junk','INBOX.Drafts',
    'INBOX.Sellers','INBOX.Frontier Labs','INBOX.Client Communication']) {
    check(Number.isSafeInteger(totals.get(folder)) && totals.get(folder)>=0);
    counts.set(folder,0);
  }
  for (const [folder,n] of totals) {
    if (counts.has(folder)) continue;
    check(typeof folder==='string' && /^INBOX\.Desk-[A-Za-z0-9-]{1,40}$/.test(folder) &&
          Number.isSafeInteger(n) && n>=0);
    counts.set(folder,0);
  }
  const key = (path,uid) => JSON.stringify([path,uid]);
  const valid = id => typeof id === 'string' && /^[^\s\x00-\x1f\x7f]{1,998}$/.test(id);
  for (const {path,uid,id,parent} of rows) {
    check(counts.has(path) && Number.isSafeInteger(uid) && uid>0 && uid<=4294967295);
    check(valid(id) && (parent===null || valid(parent)) && !byId.has(id) && !byKey.has(key(path,uid)));
    const item = Object.freeze({path,uid,id,parent});
    counts.set(path,counts.get(path)+1);
    byId.set(id,item);
    byKey.set(key(path,uid),item);
    if (parent) {
      if (!children.has(parent)) children.set(parent,[]);
      children.get(parent).push(item);
    }
  }
  for (const [path,n] of counts) check(n===totals.get(path));
  return function inspect(path,uid) {
    let root=byKey.get(key(path,uid));
    check(root);
    const seen=new Set();
    while(root.parent) {
      if (seen.has(root.id)) return {state:'cycle'};
      seen.add(root.id);
      root=byId.get(root.parent);
      if (!root) return {state:'missing_parent'};
    }
    const nodes=[root];
    for (const item of nodes) {
      if (item.path==='INBOX' && item.uid===54) return {state:'closed'};
      for (const child of children.get(item.id) || []) nodes.push(child);
    }
    return {state:'linked_only', nodes, sent:nodes.filter(x=>x.path==='INBOX.Sent').length};
  };
}
