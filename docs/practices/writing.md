# Writing

Everything the team writes is read by someone in the middle of other work: a guide page, a README, a code comment, a pull request description, an issue. These rules keep that text quick to read on the first pass. They hold on every surface. [Documentation](./documentation) adds what a project document or this guide needs, and [code comments](./code-comments) what a source file needs.

## Write for a tired reader

Write so a tired reader gets it on the first pass. Each sentence carries an idea the reader needs, rationale first and mechanics only when they surprise. Cover everything that matters, in as few words as it takes, and stop.

Write at the reader's knowledge, not yours. A term you use daily reads as jargon to a first-time contributor, such as a `Closes` line or an issue number. When a passage only parses because you already know the tool, define what you assumed, on first use.

When a draft feels dense, revise it for plainness before you ship it. The plain version is the finished one, not a step toward it.

## Plain words, plain sentences

- **Prefer the common, short word.** Reach for a technical word only when it replaces a whole clause or removes a real ambiguity.
- **Keep the plain word order.** State the point as subject, verb, object. A fronted object, an inversion or a cleft makes the reader unpack the sentence before reading it.
- **Write sentences, not labels.** A rhetorical label such as "Note:", "The reason:" or "Why this matters:" is ceremony. Write "This runs first because the cache is cold", not "Why this runs first: the cache."
- **Keep the grammar.** Concision is careful word choice. A sentence keeps its subject and its verb, and a short but cryptic text has failed.

## One claim per sentence

A sentence that strings clauses and asides together with commas loses its subject before it ends. Split it, and give each new sentence its subject again. Two short sentences beat one long one spliced together, and a chain of colons and semicolons splits the same way.

Give a rule its own sentence rather than trailing it off another as "…, so X must Y":

| Before                                                             | After                                                                  |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| …the MAC and ENC keys of an AES-CBC-HMAC key, so they must differ. | …the MAC and ENC keys of an AES-CBC-HMAC key. Both keys must differ.   |
| The rotation policy of the signing key of the tenant…              | The tenant's signing key rotates on a policy.                          |
| Each merged pull request's current labels…                         | The job reads labels from each merged pull request, as they are today. |

A chain of nouns or "of" phrases makes the reader parse backwards, and a subject built from possessives makes them assemble five words before the verb arrives. Name the thing first, then describe it in its own clause or sentence.

## Keep the subject in view

Open each sentence with the noun it is about, not "it", "this", "that" or "the former". A reader who loses the subject stops to search for it.

Use a pronoun only when its noun is the subject of the same sentence or the one just before, and nothing else could match. "The deploy applies every root, and it skips none" holds. The same "it" three sentences later does not.

Name earlier content by a plain description, never by an abstract handle the reader has to decode. A remainder names its set: "protected branches refuse anything else" is clear where "refuse the rest" sends the reader looking for a list.

## Name things once

Use one term for one concept, and keep it. Alternating synonyms, "the cache" then "the store", make the reader stop to check whether they differ.

- **Tie an abstract label to something the reader can hold.** "The intention" is vague until it is "the specification behind your idea". Name it that, then carry "specification" through.
- **Use the domain's precise term.** A paraphrase chosen for warmth can carry a connotation the precise term rules out: a convoy may lose stragglers and still be one, where an atomic landing is all or none by name.
- **Name the category of a name that doubles as a common word**, on first use. "A dedicated Tracking status" reads as a place on the board, where "Tracking" alone reads as an activity. Use the name bare afterwards.
- **Put code names in backticks**, such as a job, a file or a command. Keep the category wherever a verb or a plural could fuse with the name: "the `changes` job read" parses at once, while "the deploy's changes job read" offers three verbs in four words.
- **Name the umbrella** when one concept spans several concrete forms, and never reuse that word in its ordinary sense a line later.

Name the organizations' code and products as [A-Novel and Agora](/architecture/#a-novel-and-agora) sets out.

## State what holds

Write the choice, not the rejected alternative. "Values are stored as JSONB" is enough. "Values are stored as JSONB, never EAV" spends a clause on something the reader was never going to do, and leaves the rejected idea in their head beside the real one. Keep a counter-example only where the wrong path is the one a reader would otherwise take, and give it once.

Describe what the system has and does, and leave out what it lacks. "There is no tier between Task and Epic" summons a thing for the sole purpose of denying it. The absence you feel the urge to explain is usually one only you can see, because you just removed it or argued it away.

A sentence about what would happen under code nobody wrote defends the code instead of describing it. State the property that holds:

| Counterfactual                                      | What holds                            |
| --------------------------------------------------- | ------------------------------------- |
| A fixed counter would repeat them.                  | Both must differ.                     |
| A redacted placeholder would still leak the length. | A redaction still carries its length. |

Three uses of "would" stay, because they describe something real:

- **A previewed action** the code shows without taking it: "The dry run names the rulesets the plan would delete."
- **A condition that occurs**: "git refuses when incoming commits would clobber a locally modified file."
- **The wrong path a reader would take**: "depend on the typed structs declared here rather than reading `os.Getenv` directly."

When a warning earns its place, lead with the instruction and give it the most room. Set the failure it guards against after it, smaller: "Make the spec sharp; it is the foundation. A vague one builds the wrong thing." Leading with the failure, as in "Build from a vague one and you build the wrong thing, however clean the code, so make it sharp", hides the instruction behind the warning meant to drive it home.

## Let structure carry lists

Three or more facts of the same kind go in a list or a table, one per row, after a short lead sentence that says what they share. Four comma-separated items in a sentence are already a table. Leave out any enumeration that only restates what you just wrote.

Keep blocks short. A paragraph carries one idea in three or four sentences. An ordered chain of more than three steps, such as a middleware order, is a numbered list.

## Cut the sugar

Softening costs words and buys nothing. The reader needs the fact, not reassurance.

- **Hedges and preambles:** "note that", "in order to", "it is important to".
- **Throat-clearing:** "on purpose", "deliberately", "it is worth noting", "the case that matters".
- **Shouted words:** `MUST`, `NEVER`, `SHOULD`. Plain "must" and "only" read better.
- **Build-up that delays the point:** "two is nobody's intended answer".
- **Boilerplate:** "if you have questions or run into issues", "check existing issues".

Give every layer one job. A heading makes the task easy to find, prose supplies context or a decision rule, code carries the mechanics, and a comment records a hidden constraint. After a `## Check the account` heading and a `tool account` command, "This prints the account" adds nothing; "Continue only if it names the intended account" adds the decision. Delete any sentence, comment or check whose removal loses no fact or decision.

Cutting filler is not cutting explanation. An unfamiliar concept or a non-obvious rationale earns the words that make it clear.

## Links and punctuation

A link rides on the prose. Anchor it to a phrase that already earns its place in the sentence, and never write a clause just to hold one. "Taking time to refine it makes the whole planning process smooth", with the link on "whole planning process", reads as prose. "Refine it, and planning walks through it" reads as a footnote bolted on. When a phrase needs several links, such as the same view in two organizations, a short parenthetical carries them. A link with nowhere natural to sit means the prose needs rework, or the link goes.

- **No em dash** (U+2014), anywhere: docs, comments, commits, issues, pull requests and interface text. It spends width for nothing and reads as machine-written. Use a period, a colon, a comma or parentheses.
- **The conjunction comma** goes before "and", "but", "or" or "so" only when a full clause with its own subject follows: "the board runs itself, and you barely notice it". It never splits a compound predicate that shares the subject: "easier to write and far easier to review". "So" meaning "therefore" takes the comma; a restrictive "because" does not.
- **A title** that names both a page and the brand separates them with `|`.
- **An empty table cell** stays empty, without a dash or a placeholder.
- **No credentials in a URL.** Never write a user and a password before a host, even fake ones: GitHub's secret scanning alerts on them. Name the variables instead.

## Spelling and casing

Write American English: "initialize", "behavior". Write acronyms as their ecosystem styles them: `JSON`, `DAO`, `gRPC`, `URL`.
