interface Named {
  id: string;
  name: string;
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Members written as "@Full Name". Longer names are matched first. */
export function findMentions(text: string, members: Named[]) {
  const mentioned = new Set<string>();
  let remaining = text;
  const names = [...new Set(members.map((member) => member.name))].sort(
    (a, b) => b.length - a.length,
  );

  for (const name of names) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])@${escape(name)}(?![\\p{L}\\p{N}])`, "giu");
    if (!pattern.test(remaining)) continue;
    remaining = remaining.replace(pattern, " ");
    for (const member of members) {
      if (member.name.toLowerCase() === name.toLowerCase()) mentioned.add(member.id);
    }
  }
  return [...mentioned];
}
