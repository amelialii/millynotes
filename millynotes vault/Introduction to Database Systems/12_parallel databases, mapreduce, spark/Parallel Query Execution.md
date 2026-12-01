---
order: 38
---

## Parallel Selection

$\sigma_{A = 2}$(R), assume R is [[Parallel DBMS#Data Partitioning|block partitioned]]

```sql
SELECT * FROM R WHERE A = 2
```

- Each node runs $\sigma_{A = 2}$ on its own chunk of R
- No data needs to move between nodes → **data-parallel**


#### Implicit Union

- Parallel query plans implicitly union at the end
    - the output is the union of every node's result


#### Cost

Compute $\sigma_{A = v}(R)$ or $\sigma_{v_1 < A < v_2}(R)$

- On a conventional database: cost = B(R)
- On a database with N nodes: B(R) / N block reads on each node



## Shuffle

New operator: **Shuffle**
- Serves to re-shuffle data between processes
    - handles data routing, buffering, and flow control
- Not relational algebra, but a special operator in query plans


#### Partitioned Aggregation

$\gamma_{R.A}$(R), assume R is block partitioned

```sql
SELECT * FROM R GROUP BY R.A
```

1. **Hash shuffle** tuples
    - each node sends each tuple to node $h(R.A)$
    - now all tuples with the same R.A are on the same node
2. **Local aggregation**
    - each node runs $\gamma_{R.A}$ on what it received


#### Partitioned Hash Equijoin

$R \bowtie_{R.A = S.A} S$, assume R and S are block partitioned

```sql
SELECT *
FROM R, S
WHERE R.A = S.A
```

1. **Hash shuffle** tuples on join attributes
    - hash R.A for R tuples, hash S.A for S tuples
    - matching R and S tuples end up on the same node
2. **Local join**
    - each node runs $\bowtie_{R.A = S.A}$ on what it received

Example: R(K1, A, B), S(K2, B, C), query $R \bowtie_{R.B = S.B} S$ on 2 machines

Partition (initial placement):

| Machine | R (K1, B)          | S (K2, B)              |
| ------- | ------------------ | ---------------------- |
| M1      | (1, 20), (2, 50)   | (101, 50), (102, 50)   |
| M2      | (3, 20), (4, 20)   | (201, 20), (202, 50)   |

Shuffle on B (B = 20 → M1, B = 50 → M2):

| Machine | R' (K1, B)                 | S' (K2, B)                        |
| ------- | -------------------------- | --------------------------------- |
| M1      | (1, 20), (3, 20), (4, 20)  | (201, 20)                         |
| M2      | (2, 50)                    | (101, 50), (102, 50), (202, 50)   |

- Then each machine does a local join of R' $\bowtie$ S'


#### Multiple Shuffles

$\sigma_{R.a - T.f > 100}((R \bowtie_{R.b = S.c} S) \bowtie_{S.d = T.e} T)$, each machine holds 1/3 of R, S, T

1. Scan R, S, T on each machine
2. Shuffle R, S, T: $h(R.b)$, $h(S.c)$, $h(T.e)$
3. Local join $R \bowtie S$
4. Shuffle the intermediate result from $R \bowtie S$: $h(S.d)$
5. Local join $RS \bowtie T$
6. Local $\sigma_{R.a - T.f > 100}$



## Parallel Group By Optimization


#### Basic Parallel GroupBy

- **Compute partial aggregates before shuffling**
    - each node aggregates its local chunk first, then shuffles the (much smaller) partial results
    - MapReduce implements this as "Combiners"
- Depends on the aggregate:
    - **Distributive** → sum, count, max
        - e.g. $sum(a_1 + \dots + a_9) = sum(sum(a_1 + a_4 + a_7) + sum(a_2 + a_5 + a_8) + sum(a_3 + a_6 + a_9))$
    - **Algebraic** → avg
        - $avg(B) = sum(B) / count(B)$, so compute partial sum and count
    - **Holistic** → median
        - $median(B)$ can't be computed from partial results


#### Example Query with Group By

```sql
SELECT a, max(b) AS topb
FROM R
WHERE a > 0
GROUP BY a
```

Each machine holds 1/3 of R; plan on every machine (bottom to top):

1. scan
2. $\sigma_{a > 0}$
3. $\gamma_{a, max(b) \to b}$ (partial aggregate)
4. hash on a (shuffle)
5. $\gamma_{a, max(b) \to topb}$ (final aggregate)



## Broadcast Join

#### Optimization Joins for Small Relations

When joining R and S:
- If |R| >> |S|
    - leave R where it is
    - replicate the entire S relation across nodes
- Also called a **small join** or a **broadcast join**

Example: same query as [[#Multiple Shuffles]], but S and T are small

- Broadcast S and T to every machine, R never moves
- Each machine: $R \bowtie S$, then $RS \bowtie T$, then $\sigma_{R.a - T.f > 100}$



## Speedup and Scaleup

Consider:
- Query: $\gamma_{A, sum(C)}(R)$
- Runtime: dominated by reading chunks from disk

If we double the number of nodes P, what is the new running time?
- Half (each server holds ½ as many chunks) → **speedup**

If we double both P and the size of R, what is the new running time?
- Same (each server holds the same # of chunks) → **scaleup**



## Skew

#### The Justin Bieber Effect

- [[Parallel DBMS#Data Partitioning|Hashing]] data to nodes is very good when the chosen attribute approximates a uniform distribution
- Certain nodes will become bottlenecks if a poorly chosen attribute is hashed


#### Reasons for Skew

- Some partitions get more input tuples than others
    - range-partition instead of hash
    - some values are very popular
        - heavy hitter values, e.g. 'Justin Bieber'
    - selection before join with different selectivities
- Some partitions generate more output tuples than others



## Skew Handling Techniques

#### Balanced Range Partitioning

If using range partition:
- Ensure each range gets the same number of tuples
    - e.g. {1, 1, 1, 2, 3, 4, 5, 6} → [1, 2] and [3, 6]
- Eq-depth vs eq-width histograms
    - eq-depth: each bucket has the same # of tuples
    - eq-width: each bucket covers the same range of values


#### More Partitions Than Nodes

- Create more partitions than nodes
- And be smart about scheduling the partitions
- Note: MapReduce uses this technique


#### Subset-Replicate (a.k.a. "skewedJoin")

- Given $R \bowtie_{A = B} S$
- Given a heavy hitter value R.A = 'v' (i.e. 'v' occurs very many times in R)
    - partition R tuples with value 'v' across all nodes
        - e.g. block-partition, or hash on other attributes
    - replicate S tuples with value 'v' to all nodes
- R = the build relation
- S = the probe relation
