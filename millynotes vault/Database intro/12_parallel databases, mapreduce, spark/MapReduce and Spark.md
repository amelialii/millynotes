---
order: 39
---

## Apache Hadoop

#### The Apache Software Foundation

- Decentralized organization of developers
- Projects are free and open source software

#### Hadoop

- Two-part distributed system of data storage and processing
    - **Storage**: Hadoop Distributed File System (HDFS)
        - originated from Google File System
    - **Processing**: Hadoop MapReduce
        - algorithm originally published from Google


#### Distributed File System (DFS)

- Purpose is to store and manage access to large files (tables) that are terabytes or petabytes large
- Structure:
    - files are partitioned into chunks (~64MB)
    - each chunk is replicated 3+ times to provide fault tolerance
- Lots of different implementations:
    - HDFS
    - Google Cloud Storage (GCS)
    - Amazon S3
    - Azure Blob Storage



## MapReduce

- Provided a fundamental and easy-to-use distributed programming paradigm
- Format $\rightarrow$ Implicitly Group $\rightarrow$ Analyze


#### Program Pattern

1. **Map**
    - read data (from disk)
    - extract info from each tuple
    - transform it into a useful key-value format
2. **Shuffle** key-value pairs into groups based on keys
3. **Reduce**
    - perform analysis on groups
    - write results (to disks)

- Complex jobs need multiple map-reduce phases


#### Counting Example

Count the number of times each word appears in a collection of text documents.

```
Map(Document d):
    for each word w in d:
        emitIntermediate(w, 1)

Reduce(String w, Seq<Int> i):
    count = 0
    for each int n in i:
        count += n
    emit(w, count)
```

- Map implicitly iterates through all data elements
- Reduce implicitly iterates through all key groups with their respective sequence of values

Documents: "apple banana orange", "orange grapefruit orange", "apple apple apple"

1. Map → (apple, 1), (banana, 1), (orange, 1), (orange, 1), ...
2. Shuffle/group → (apple, [1, 1, 1, 1]), (banana, [1]), (orange, [1, 1, 1]), (grapefruit, [1])
3. Reduce → (apple, 4), (banana, 1), (orange, 3), (grapefruit, 1)


#### RA Example

Implement [[Parallel Query Execution#Partitioned Hash Equijoin|Partitioned Hash Equijoin]] in MapReduce

```sql
SELECT *
FROM R, S
WHERE R.A = S.A
```

```
Map(Tuple t):
    if t is from R:
        emitIntermediate(t.A, ("R", t))
    if t is from S:
        emitIntermediate(t.A, ("S", t))

Reduce(String s, Seq<(String, Tuple)> ts):
    List<Tuple> r
    List<Tuple> s
    for each pair p in ts:
        if p.label = "R": add p.t to r
        if p.label = "S": add p.t to s
    for each tuple tr in r, ts in s:
        emit(tr, ts)
```

- Key is the join attribute
- Reduce is a nested loop join, where we are guaranteed R.A = S.A



## MapReduce Implementation Details

#### Backup Tasks

- **Straggler** = a machine that takes unusually long time to complete one of the last tasks, e.g.
    - bad disk forces frequent correctable errors (30MB/s → 1MB/s)
    - the cluster scheduler has scheduled other tasks on that machine
- Stragglers are a main reason for slowdown
- Solution: pre-emptive backup execution of the last few remaining in-progress tasks


#### Skew

- Reduce tasks do not begin until all map tasks are finished
- See [[Parallel Query Execution#Skew|Skew]]


#### Fault Tolerance

- Distributed Systems 101: something is gonna fail
    - a multi-petabyte job might run on ~10000 servers
    - say a server fails once per year (~9000 hours)
    - we expect a server to fail within an hour
- MapReduce implements fault tolerance via writing intermediate results to disk
    - jobs are slow because of write IOs



## Apache Spark

- Open source system from UC Berkeley
- Fast distributed processing on top of HDFS
    - Spark is not a DBMS
    - commonly used as an "execution engine"
- Used frequently in:
    - ETL pipelines and data streams
    - machine learning
    - building other distributed systems (like databases)


#### Spark Fault Tolerance

- MapReduce is slow if there are intermediate results that are written to disk
- Spark's solution: compute in-memory, but keep track of how it was computed (query plan)
    - can't have IO cost if you don't have IO
- RAM is expensive but getting cheaper with higher capacities
    - AMD EPYC can support 4TB / CPU socket
    - Intel Xeon can support 3TB / CPU socket
    - single nodes can support 8 CPU sockets


#### Resilient Distributed Dataset (RDD)

- A distributed, immutable relation and a **lineage**
    - a lineage is essentially an RA plan
- Recovery is easy, fast, and efficient:
    - failed worker will lose everything
    - master node detects failure
    - master node issues commands by looking at the lineage to recompute exactly what partition was lost
- e.g. in a partitioned hash join, if Node 2 fails, only Node 2's partition is recomputed on a new node (Node 2')


#### Tangent: Data Centers

- Who would need a system with that much RAM? Not many.
    - running "bare-metal" (single-tenant) is usually only needed for highly secure applications like in defense
    - unlikely the machine is constantly active
    - huge upfront cost
    - owner is liable for protection, damage, and failures
- Cloud providers have them though, because of:
    - economies of scale
    - many users can take turns on multiple machines
    - hypervisors (VMMs) and virtual machines (VMs) allow many users to share individual machines



## Using Spark

- Spark APIs for Java, Scala, and Python
- Spark has a SQL interface called **SparkSQL**
    - lets you write SQL code directly instead of Spark code
- Java objects:
    - `SparkSession`
    - `Row`
    - `Dataset<Row>` → closest analog to a table
    - `JavaRDD<T>` → general collection of elements of type T


#### Setting Up Spark

Local execution:
1. Install Spark

Cluster execution (more involved but still managed by Spark):
1. Install Spark on all nodes
2. Have all nodes know about each other (via hosts file)
3. Make sure the master node can SSH into worker nodes
4. Use provided Spark scripts to spin up the cluster

- All automatic on cloud services
    - Amazon Elastic MapReduce (EMR)
    - Google Dataproc
    - Azure Databricks


#### SparkSession

- The `SparkSession` object is an interface that lets us issue commands in Spark

```java
SparkSession sparkCluster = SparkSession.builder()
    .appName("MyApp")
    .getOrCreate();

SparkSession sparkLocal = SparkSession.builder()
    .appName("MyApp")
    .config("spark.master", "local")
    .getOrCreate();
```


#### Reading Parquet Data

- Apache Parquet is a data storage format for Hadoop-based systems
- Interpreting Parquet data is prebuilt into Spark

```java
Dataset<Row> d = sparkCluster.read().parquet("some file path");
```


#### Dataset and Row

- `Dataset<Row>` = DataFrame = Table
- Dataset functional API is essentially RA and some extra operators:
    - `agg(…)`, `groupBy(…)`, `join(…)`, `orderBy(…)`, `select(…)`, `map(…)`, `reduce(…)`, ...


#### SparkSQL

- We can label Datasets as tables and then query using SQL directly through Spark

```java
Dataset<Row> d = sparkCluster.read().parquet("some file path");
d.createOrReplaceTempView("myTable");
Dataset<Row> r = sparkCluster.sql("SELECT * FROM myTable WHERE attr = ''");
```



## Transformations and Actions

- SparkSQL queries must be optimized at runtime
- Java native Spark queries can be checked and optimized at compile time
- Spark functional API:
    - **Transformations** (map, reduce, join, filter, …)
        - lazy evaluation
        - Dataset → Dataset (e.g. RA operation)
    - **Actions** (count, reduce, save, foreach, …)
        - eager evaluation
        - Dataset → non-Spark format


#### Lazy versus Eager Evaluation

- Eager operators are executed immediately
- Lazy operators wait for an eager operator to trigger execution
    - chained lazy operators will make an operator tree
    - operator tree is the [[#Resilient Distributed Dataset (RDD)|lineage]]
    - Spark will optimize the operator tree before execution (optimize like RA)

```java
Dataset<Row> d = sparkCluster.read().parquet("some file path");
d.join(…)       // lazy
 .crossJoin(…)  // lazy
 .filter(…)     // lazy
 .groupBy(…)    // lazy
 .filter(…)     // lazy
 .foreach(…);   // eager!
```


#### JavaRDD

- JavaRDD is more general than Dataset
    - Dataset = Table
    - JavaRDD = Collection
- Very similar functional API to Dataset:
    - transformations: lazy, JavaRDD → JavaRDD
    - actions: eager, JavaRDD → non-Spark format


#### JavaRDD and Java 8 Lambdas

- JavaRDDs are built like collections so lambdas (anonymous functions) are used in transformations

```java
Dataset<Row> d = sparkCluster.read().parquet("some file path");
JavaRDD<Row> r = d.javaRDD();
JavaRDD<Row> f = r.filter(row -> row.getString(4).equals("hello there"));
```

```java
errors = lines.filter(l -> l.startsWith("ERROR"));
```

is the same as:

```java
class FilterFn implements Function<Row, Boolean> {
    Boolean call(Line l) {
        return l.startsWith("ERROR");
    }
}
errors = lines.filter(new FilterFn());
```



## Full Spark Example

Given a large log file hdfs://logfile.log, retrieve all lines that:
- start with "ERROR"
- contain the string "sqlite"

```java
s = SparkSession.builder()...getOrCreate();

lines = s.read().textFile("hdfs://logfile.log");          // JavaRDD<String>
errors = lines.filter(l -> l.startsWith("ERROR"));          // transformation (build plan)
sqlerrors = errors.filter(l -> l.contains("sqlite"));       // transformation (build plan)
sqlerrors.collect();                                         // action (trigger plan execution)
```

- Reading a text file instantiates a JavaRDD of String (`JavaRDD<String>`)

Full version:

```java
// Create an interface to Spark
SparkSession sparkCluster = SparkSession.builder()
    .appName("MyApp")
    … // any other configs
    .getOrCreate();

// Acquire data (textFile will delimit by newline)
Dataset<String> d = sparkCluster.read().textFile("hdfs://logfile.log");

// Convert Dataset into JavaRDD
JavaRDD<String> r = d.javaRDD();

// Form and execute query
List<String> f = r.filter(line -> line.startsWith("ERROR"))
                  .filter(line -> line.contains("sqlite"))
                  .collect();
```
