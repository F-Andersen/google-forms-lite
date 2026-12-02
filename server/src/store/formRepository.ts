import type { FormRecord } from '../models';

/** In-memory form storage. Insertion order is preserved by Map. */
export class FormRepository {
  private readonly forms = new Map<string, FormRecord>();

  insert(form: FormRecord): FormRecord {
    this.forms.set(form.id, form);
    return form;
  }

  findById(id: string): FormRecord | undefined {
    return this.forms.get(id);
  }

  /** Newest first. */
  findAll(): FormRecord[] {
    return [...this.forms.values()].reverse();
  }
}
