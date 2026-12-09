# Practices

These pages hold how A-Novel code is written, in every repository of both organizations. A
repository's `CONTRIBUTING.md` adds only what is its own, and links here for the rest. When a page and
the code disagree, the code is the truth and the page gets fixed.

## What every change shares

**Read before you change.** Read the file you edit, its siblings and the interfaces around it. The
codebases are deliberately consistent, so coherence with the surrounding code outranks personal
preference. When two files disagree, the newer one and the one closest to your change usually win.
Ask when it stays unclear.

**Look up an API before you use it.** Check the official documentation and release notes of a
package or a non-trivial standard-library API first. APIs evolve, and the first approach that comes to
mind is often not the idiomatic one.

**Build the smallest complete solution.** Fewer instructions for a reader to hold, fewer moving parts,
and nothing speculative. [Simplicity](./simplicity) explains how to find it and the performance traps
short code hides.

**Keep dependencies few, broad and trusted.** A new package needs a reason and an approval.
[Choosing dependencies](./choosing-dependencies) walks through the decision.

**Let the tools check what they can.** Every repository runs the same family of format, lint and
generate scripts, and CI runs them again. [Package scripts](./package-scripts) lists them.

**Document as you change.** A changed symbol gets its doc comment in the same commit, and a changed
practice gets its page in the same pull request. [Code comments](./code-comments) and
[Documentation](./documentation) say how.

## Find the page you need

Open the page of the language or file kind you are touching. Most changes touch two or three: a service
endpoint meets Go, SQL and the REST contract, and a screen meets browser code, Svelte and the uikit
rules in [Storybook](https://a-novel-kit.github.io/uikit/). For how work moves from an idea to a
release, see [How we work](/process/). For how the system is shaped, see
[Architecture](/architecture/).
