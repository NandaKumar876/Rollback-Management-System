import type { Tx } from "./client";
export function audit(tx: Tx, workspaceId: string | null, actor: string, operation: string, resource: string) {
  return tx.auditLog.create({data:{workspaceId, actor, operation, resource}});
}
export async function announce(tx: Tx, workspaceId: string, actor: string, kind: string, resource: string, message: string) {
  await audit(tx, workspaceId, actor, kind, resource);
  await tx.notification.create({data:{workspaceId,kind,resource,message}});
}
