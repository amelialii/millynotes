---
order: 37
---

## Scaling the DBMS

#### Building Parallel DBMS

- Data model? Relational
- Scaleup goal? OLAP
- Architecture? Shared-Nothing


#### OLTP vs OLAP

**OLTP** ("Online Transaction Processing") $\rightarrow$ transactions per second
- e.g. Amazon, Facebook, Twitter, ... 
- Goal: increase [[Transactions & ACID|transaction]] throughput

**OLAP** ("Online Analytical Processing") → query response time
- Entire parallel system answers one query
- Goal: improve query runtime
- Use case: analysis of massive datasets



## Architectures

P = processor, M = memory, D = disk

#### Shared-Memory

- Shared main memory and disks
    - P's connect through an interconnection network (motherboard) to a global memory and D's
- Expensive to scale
- Easiest to implement on


#### Shared-Disk

- Only shared disks
    - each P has its own M, all connect through an interconnection network (SAN + SCSI) to the D's
- No contention for memory and high availability
- Typically 1-10 machines


#### Shared-Nothing

- Each machine has its own P, M, and D
- Uses cheap, commodity hardware (interconnection network is TCP)
- No contention for memory and high availability
- Theoretically can scale infinitely
- Hardest to implement on


#### Shared-Nothing Execution Basics

- Multiple DBMS instances (= processes), also called **nodes**, execute on machines in a cluster
    - one node plays the role of the **coordinator**
    - other nodes play the role of **workers**
- Workers execute queries
    - typically all workers execute the same plan
    - workers can execute multiple queries at the same time



## Data Partitioning

#### Option 1: Unpartitioned Table

- Entire table on just one node in the system
- Will bottleneck any query we need to run in parallel
- So we choose a partitioning scheme to divide rows among machines


#### Option 2: Block Partitioning

- Tuples are horizontally (row) partitioned by raw size, with no ordering considered
- With N nodes and B(R) = K:
    - $B(R_1) = B(R_2) = \dots = B(R_N) = K / N$


#### Option 3: Range Partitioning

- Node contains tuples in chosen attribute ranges
- With N nodes, on attribute A:
    - $R_1$: $-\infty < A \le v_1$
    - $R_2$: $v_1 < A \le v_2$
    - ...
    - $R_N$: $v_N < A < \infty$


#### Option 4: Hash Partitioning

- Node contains tuples with chosen attribute hashes
- With N nodes, on attribute A, tuple goes to node $h(A) \% N$
    - $R_1$: $h(A) \% N = 1$
    - $R_2$: $h(A) \% N = 2$
    - ...
    - $R_N$: $h(A) \% N = 0$
- Very good when the hashed attribute approximates a uniform distribution
    - a poorly chosen attribute makes certain nodes bottlenecks → [[Parallel Query Execution#Skew|Skew]]
