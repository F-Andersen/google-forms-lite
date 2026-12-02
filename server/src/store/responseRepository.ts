import type { ResponseRecord } from '../models';

/** In-memory response storage indexed by form id: every read is scoped to one form. */
export class ResponseRepository {
  private readonly byFormId = new Map<string, ResponseRecord[]>();

  insert(response: ResponseRecord): ResponseRecord {
    const list = this.byFormId.get(response.formId);
    if (list) {
      list.push(response);
    } else {
      this.byFormId.set(response.formId, [response]);
    }
    return response;
  }

  /** Oldest first. */
  findByFormId(formId: string): ResponseRecord[] {
    return [...(this.byFormId.get(formId) ?? [])];
  }

  countByFormId(formId: string): number {
    return this.byFormId.get(formId)?.length ?? 0;
  }
}
