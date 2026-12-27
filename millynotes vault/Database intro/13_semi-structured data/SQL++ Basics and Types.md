---
order: 41
---

## The 5 W's of AsterixDB

- **Who**: M. J. Carey & co.
- **What**: "A Scalable, Open Source BDMS"
    - it is now also an Apache project
- **Where**: UC Irvine, Cloudera Inc, Google, IBM, …
- **When**: 2014
- **Why**: to develop a next-gen system for managing [[Semi-structured Data|semi-structured data]]


#### Asterix Data Model (ADM)

- Nearly identical to the JSON standard
- Some additions
    - new primitive: universally unique identifier (uuid)
        - ex: `123e4567-e89b-12d3-a456-426655440000`
        - useful for auto-generating unique keys
    - new derived type: multiset
        - like an array but unordered
        - encapsulated by double curly braces `{{ }}`
- Queried data must be a multiset or array



## The 5 W's of SQL++

- **Who**: K. W. Ong & Y. Papakonstantinou
- **What**: a query language that is applicable to JSON native stores and SQL databases
- **Where**: UC San Diego
- **When**: 2015
- **Why**: stand in for other semi-structured query languages that lack formal semantics



## SQL++ Hello World

#### Array Data

```sql
SELECT x.phone
FROM [
  {"name": "Dan", "phone": [300, 150]},
  {"name": "Alvin", "phone": 420}
] AS x;

-- output, same for-loop semantics like in SQL
/*
{ "phone": [300, 150] }
{ "phone": 420 }
*/
```


#### Multiset Data

```sql
SELECT x.phone
FROM {{
  {"name": "Dan", "phone": [300, 150]},
  {"name": "Alvin", "phone": 420}
}} AS x;

-- same output as array data
```


#### Trying to Query an Object

```sql
-- error
SELECT x.phone
FROM {"name": "Dan", "phone": [300, 150]} AS x;

-- output
/*
Type mismatch: function scan-collection expects its 1st input parameter
to be type multiset or array, but the actual input type is object
[TypeMismatchException]
*/
```


#### Null Values

```sql
SELECT x.phone
FROM [
  {"name": "Dan", "phone": [300, 150]},
  {"name": "Alvin", "phone": null}
] AS x;

-- output, null works like in SQL
/*
{ "phone": [300, 150] }
{ "phone": null }
*/
```


#### Missing Values

```sql
SELECT x.phone
FROM [
  {"name": "Dan", "phone": [300, 150]},
  {"name": "Alvin"}
] AS x;

-- output, missing data is simply passed over (beware of typos!)
/*
{ "phone": [300, 150] }
{ }
*/
```

```sql
SELECT x.fone -- intentional typo
FROM [
  {"name": "Dan", "phone": [300, 150]},
  {"name": "Alvin", "phone": 420}
] AS x;

-- output, beware of typos! No errors are thrown
/*
{ }
{ }
*/
```


#### Keyword Order

```sql
FROM [
  {"name": "Dan", "phone": [300, 150]},
  {"name": "Alvin", "phone": 420}
] AS x
WHERE is_array(x.phone) OR x.phone > 100
GROUP BY x.name, x.phone
HAVING x.name = "Dan" OR x.name = "Alvin"
SELECT x.phone
ORDER BY x.name DESC;

-- output, finally the keyword order matches FWGHOS!
/*
{ "phone": [300, 150] }
{ "phone": 420 }
*/
```



## DDL and DML

| | SQL Examples | SQL++ Examples |
|---|---|---|
| **Data Description Language (DDL)**<br>schema manipulation | `CREATE DATABASE…`<br>`CREATE TABLE…`<br>`CREATE INDEX…`<br>`DROP TABLE…`<br>`ALTER TABLE…` (unique) | `CREATE DATAVERSE…`<br>`CREATE TYPE…` (unique)<br>`CREATE DATASET…`<br>`CREATE INDEX…`<br>`DROP DATASET…` |
| **Data Manipulation Language (DML)**<br>data manipulation | `SELECT…FROM…`<br>`INSERT INTO…`<br>`DELETE FROM…` | `SELECT…FROM…`<br>`INSERT INTO…`<br>`DELETE FROM…` |


#### Data Definition Language (DDL)

- Extremely similar to the relational world

| Functionality | RDBMS | AsterixDB |
|---|---|---|
| Namespace | Database | Dataverse |
| Data Collection | Table | Dataset |
| Data Access | [[Indexes\|Index]] | Index |



## Types

- Need to describe person schema
    - person schema needs orders schema!
- Need a way to specify top-level collection (**Dataset**) in addition to general collection schema (**(Reusable) Type**)
- Types define the schema of some collection (not necessarily a top-level one)
- How to:
    - list all required fields
    - list all optional fields with "?" (can be missing)
    - specify CLOSED/OPEN
        - CLOSED → no other fields except the listed ones are allowed
        - OPEN → extra fields (not listed) are allowed


#### Closed Types

- Strict adherence to schema (no additional fields)

```sql
USE myDB;
DROP TYPE PersonType IF EXISTS;
CREATE TYPE PersonType AS CLOSED {
  name: string,
  phone: int,
  email: string?
}
```

```json
[
  { "name": "Dan", "phone": 5551234567, "email": "suciu@cs" },
  { "name": "Alvin", "phone": 5552345678, "likesBananas": true }
]
```

- Can't use unspecified fields (`"likesBananas"`)


#### Open Types

- Allows additional fields

```sql
USE myDB;
DROP TYPE PersonType IF EXISTS;
CREATE TYPE PersonType AS OPEN {
  name: string,
  phone: int,
  email: string?
}
```

```json
[
  { "name": "Dan", "phone": 5551234567, "email": "suciu@cs" },
  { "name": "Alvin", "phone": 5552345678, "likesBananas": true }
]
```


#### Collection Data Types

- Data can be a collection

```sql
USE myDB;
DROP TYPE PersonType IF EXISTS;
CREATE TYPE PersonType AS CLOSED {
  name: string,
  phone: [int]
}
```

```json
[
  { "name": "Dan", "phone": [5551234567] },
  { "name": "Alvin", "phone": [5552345678, 5553456789] },
  { "name": "Magda", "phone": [] }
]
```

- Beware of non-uniform data
    - types can be undefined and thus non-uniform(!)
    - "phone" has three representations below: primitive, array, missing
    - we will have tool in query language to account for this

```json
[
  { "name": "Dan", "phone": 5551234567 },
  { "name": "Alvin", "phone": [5552345678, 5553456789] },
  { "name": "Magda" }
]
```



## Dataset Keys

- Must be present for a dataset
    - for lookup ability
    - secondary indexing
    - sharding/partitioning

```sql
USE myDB;
DROP TYPE PersonType IF EXISTS;
CREATE TYPE PersonType AS CLOSED {
  name: string,
  phone: int
}
DROP DATASET Person IF EXISTS;
CREATE DATASET Person(PersonType)
  PRIMARY KEY name;
```


#### What if there are no good keys?

- Autogenerate

```sql
CREATE DATASET Person(PersonType)
  PRIMARY KEY myKey AUTOGENERATED;
```

- Each object will have a uuid field named "myKey"
