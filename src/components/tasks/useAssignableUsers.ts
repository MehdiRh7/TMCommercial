import { useEffect, useMemo, useState } from 'react';
import type { User, WorkTeam } from '../../types';
import { fetchAllUsersPB } from '../../services/dataService';
import { fetchAssignableTeams, getAssignmentLimit, getAssignablePosts, type AssignmentLimit, type AssignablePosts } from '../../services/nexusApi';

/**
 * Whom the signed-in person may give work to - the same limits as the task form: the posts they may refer to where
 * tasks go to posts, otherwise the people at their own level or below. Until the limits are known nobody is offered
 * (`ready` is false). The person themselves is never in `people`: `me` is kept apart for «برای خودم».
 */
export function useAssignableUsers(currentUser: User): {
  people: User[];
  teams: WorkTeam[];
  postOf: Map<string, string>;
  ready: boolean;
} {
  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<WorkTeam[]>([]);
  const [limit, setLimit] = useState<AssignmentLimit | null>(null);
  const [posts, setPosts] = useState<AssignablePosts | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    fetchAllUsersPB().then((list) => setUsers(list.filter((u) => u.id !== currentUser.id))).catch(() => setUsers([]));
    fetchAssignableTeams().then(setTeams).catch(() => setTeams([]));
    Promise.all([getAssignmentLimit().catch(() => null), getAssignablePosts().catch(() => null)])
      .then(([l, p]) => { setLimit(l); setPosts(p); })
      .finally(() => setReady(true));
  }, [currentUser.id]);

  const postOf = useMemo(() => {
    const map = new Map<string, string>();
    if (posts?.enabled) for (const p of posts.posts) if (p.holderUserId && !p.blocked) map.set(p.holderUserId, p.title);
    return map;
  }, [posts]);

  const people = useMemo(() => {
    if (!ready) return [];
    const allowed = posts?.enabled
      ? users.filter((u) => postOf.has(u.id))
      : users.filter((u) => {
          const blocked = new Set(limit?.blockedUserIds || []);
          const only = limit?.allowedUserIds ? new Set(limit.allowedUserIds) : null;
          return !blocked.has(u.id) && (!only || only.has(u.id));
        });
    return [...allowed].sort((a, b) => (a.name || a.username).localeCompare(b.name || b.username, 'fa'));
  }, [users, limit, posts, postOf, ready]);

  return { people, teams, postOf, ready };
}
