using System;
using System.Collections.Concurrent;
using System.Collections.Generic;

namespace AIE
{
    /// <summary>At most so many tries in a span of time from one address, kept in memory (one server).</summary>
    public static class RateLimit
    {
        private static readonly ConcurrentDictionary<string, Queue<DateTime>> Seen = new ConcurrentDictionary<string, Queue<DateTime>>();

        public static bool Over(string what, string who, int max, TimeSpan span)
        {
            var now = DateTime.UtcNow;
            var q = Seen.GetOrAdd(what + "|" + (who ?? "?"), _ => new Queue<DateTime>());
            lock (q)
            {
                while (q.Count > 0 && now - q.Peek() > span) q.Dequeue();
                if (q.Count >= max) return true;
                q.Enqueue(now);
                return false;
            }
        }
    }
}
