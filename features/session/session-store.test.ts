import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useExpectedStatus, useSessionStore } from './session-store';

const user = { id: 'u1', name: 'Mai', phone: '0900000000' };

describe('useSessionStore', () => {
  beforeEach(() => { localStorage.clear(); useSessionStore.setState({ user: null, status: 'unknown' }); });

  it('starts in the unknown state', () => {
    expect(useSessionStore.getState().status).toBe('unknown');
    expect(useSessionStore.getState().user).toBeNull();
  });

  it('setUser with a user authenticates', () => {
    useSessionStore.getState().setUser(user);
    expect(useSessionStore.getState().status).toBe('authenticated');
    expect(useSessionStore.getState().user?.name).toBe('Mai');
  });

  it('setUser with null resolves to anonymous, not unknown', () => {
    useSessionStore.getState().setUser(null);
    expect(useSessionStore.getState().status).toBe('anonymous');
  });

  it('clear returns to anonymous', () => {
    useSessionStore.getState().setUser(user);
    useSessionStore.getState().clear();
    expect(useSessionStore.getState().status).toBe('anonymous');
    expect(useSessionStore.getState().user).toBeNull();
  });

  it('does not write to storage', () => {
    useSessionStore.getState().setUser(user);
    expect(window.localStorage.getItem('vivimoon-session')).toBeNull();
    expect(window.sessionStorage.getItem('vivimoon-session')).toBeNull();
  });
});

describe('useExpectedStatus', () => {
  const reload = () => useSessionStore.setState({ user: null, status: 'unknown' });
  const expected = () => renderHook(() => useExpectedStatus()).result.current;
  beforeEach(() => { localStorage.clear(); reload(); });

  it('is unknown on a device that remembers nothing', () => {
    expect(expected()).toBe('unknown');
  });

  it('is what the last visit ended as, until the session is checked', () => {
    useSessionStore.getState().setUser(user);
    reload();
    expect(expected()).toBe('authenticated');
    useSessionStore.getState().clear();
    reload();
    expect(expected()).toBe('anonymous');
    useSessionStore.getState().setUser(user);
    useSessionStore.getState().setUser(null);
    reload();
    expect(expected()).toBe('anonymous');
  });

  it('gives way to the session once that is known', () => {
    useSessionStore.getState().setUser(user);
    useSessionStore.setState({ user: null, status: 'anonymous' });
    expect(expected()).toBe('anonymous');
  });

  it('keeps a yes or a no on the device, and nothing of the member', () => {
    useSessionStore.getState().setUser(user);
    expect({ ...localStorage }).toEqual({ 'vivimoon-signed-in': '1' });
    useSessionStore.getState().clear();
    expect({ ...localStorage }).toEqual({ 'vivimoon-signed-in': '0' });
  });
});
