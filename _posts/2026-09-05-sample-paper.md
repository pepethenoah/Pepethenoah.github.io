---
title: "A Note on Fixed Points in Ordered Sets"
type: paper
tags: [mathematics, logic]
lang: en
math: true               # 수식이 있는 글이면 true
# pdf: /assets/pdf/sample-paper.pdf   # 원본 PDF가 있으면 경로를 적어요
abstract: |
  This is a sample paper used to demonstrate how papers look on this site,
  including an abstract, section headings, and mathematical notation.
---

## 1. Introduction

Let $$(L, \le)$$ be a complete lattice and $$f : L \to L$$ a monotone map. The
Knaster–Tarski theorem states that the set of fixed points of $$f$$ is itself a
complete lattice. In particular, $$f$$ has a least fixed point

$$
\mu f = \bigwedge \{\, x \in L : f(x) \le x \,\}.
$$

## 2. Main result

**Theorem 1.** *If $$f$$ is monotone, then $$f(\mu f) = \mu f$$.*

*Proof.* Let $$P = \{ x : f(x) \le x \}$$ and $$a = \bigwedge P$$. For every
$$x \in P$$ we have $$a \le x$$, hence $$f(a) \le f(x) \le x$$. So $$f(a)$$ is a lower
bound of $$P$$, giving $$f(a) \le a$$. By monotonicity $$f(f(a)) \le f(a)$$, so
$$f(a) \in P$$ and therefore $$a \le f(a)$$. $$\blacksquare$$

## References

1. A. Tarski, *A lattice-theoretical fixpoint theorem and its applications*, 1955.
