import { describe, expect, it } from 'vitest';
import { BodyError, readBody } from '~/lib/http.server';
import { diagnosticJson, tipJson } from '~/lib/serialise';

const post = (body: string, type: string) =>
  new Request('http://x/api', { method: 'POST', body, headers: { 'Content-Type': type } });

describe('readBody', () => {
  it('parses JSON objects and form bodies', async () => {
    expect(await readBody(post('{"a":1}', 'application/json'))).toEqual({ a: 1 });
    expect(await readBody(post('a=1&b=two', 'application/x-www-form-urlencoded'))).toEqual({
      a: '1',
      b: 'two',
    });
  });

  it('rejects bad JSON, non-objects and huge bodies', async () => {
    await expect(readBody(post('{nope', 'application/json'))).rejects.toMatchObject({
      status: 400,
    });
    await expect(readBody(post('[1]', 'application/json'))).rejects.toBeInstanceOf(BodyError);
    await expect(readBody(post('x'.repeat(20_000), 'text/plain'))).rejects.toMatchObject({
      status: 413,
    });
  });
});

describe('serialise', () => {
  it('keeps the original field names', () => {
    const createdAt = new Date('2022-05-25T13:49:00Z');
    const tip = tipJson({ id: 'id1', username: 'Leo', topic: 'ux', body: 'A tip body', createdAt });
    expect(tip).toMatchObject({ tip_id: 'id1', tip: 'A tip body', topicLabel: 'UX' });
    expect(tip.createdAt).toBe('2022-05-25T13:49:00.000Z');
    const diag = diagnosticJson({ id: 'd1', form: 'tip', errors: { tip: 'x' }, createdAt });
    expect(diag).toEqual({
      error_id: 'd1',
      form: 'tip',
      time: createdAt.getTime(),
      errors: { tip: 'x' },
    });
  });
});
