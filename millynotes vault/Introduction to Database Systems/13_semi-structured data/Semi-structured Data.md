---
order: 40
---

## NoSQL and Documents

#### "document"

- Loose terminology
- Any "parsable" file qualifies
    - ex: MongoDB can handle CSV files


#### Semi-structured Documents

- Some notion of tagging to mark down semantics
- **XML**: tags surround the respective data
- **Protobuf**: able to record field number and type but not name
- **JSON**: tags introduce the respective data



## Relational vs Semi-structured Tradeoffs

- **Relational Model**
    - fixed schema
    - flat data
    - basic retrieval process:
        1. retrieve table
        2. run through rows
        3. return data
- **Semi-structured**
    - self-described schema
    - tree-structured data
    - basic retrieval process:
        1. retrieve document
        2. parse document tree
        3. return data
- Semi-structured: less well-defined/more flexible
- Semi-structured: inefficient encoding/easy exchange of data



## JSON Standard

- **JavaScript Object Notation (JSON)**
    - "Lightweight text-based open standard designed for human-readable data interchange"

```json
{
  "book": [
    {
      "id": "01",
      "language": "Java",
      "author": "H. Javeson",
      "year": 2015
    },
    {
      "author": "E. Sepp",
      "id": "07",
      "language": "C++",
      "edition": null,
      "sale": true
    }
  ]
}
```


#### Types

- **Primitives** include:
    - String (in quotes)
    - Numeric (unquoted number)
    - Boolean (unquoted true/false)
    - Null (literally just null)
- **Objects** are an unordered collection of name-value pairs:
    - `"name": <value>`
    - values can be primitives, objects, or arrays
    - enclosed by `{ }`
- **Arrays** are an ordered list of values:
    - order is preserved in interpretation
    - may contain any mix of types
    - enclosed by `[ ]`


#### Duplicate Fields

- JSON Standard too expressive
    - implementations restrict syntax
    - ex: duplicate fields

```js
// NOT ALLOWED (duplicated authors)
{
  "id": "01",
  "language": "Java",
  "author": "H. Javeson",
  "author": "D. Suciu",
  "author": "A. Cheung",
  "year": 2015
}

// OK (author array)
{
  "id": "01",
  "language": "Java",
  "author": ["H. Javeson", "D. Suciu", "A. Cheung"],
  "year": 2015
}

```



## From Relational to Semi-structured

#### What is a table in semi-structured land?

- Tables are just an array of elements (rows)
- Rows are just simple (unnested) objects

| Name | Phone |
|---|---|
| Dan | 555-123-4567 |
| Alvin | 555-234-5678 |
| Magda | 555-345-6789 |

```json
{
  "person": [
    { "name": "Dan",   "phone": "555-123-4567" },
    { "name": "Alvin", "phone": "555-234-5678" },
    { "name": "Magda", "phone": "555-345-6789" }
  ]
}
```


#### How can [[NULL]] be represented?

```json
{ "name": "Magda", "phone": null }
```

```json
{ "name": "Magda" }
```

- OK for field to be missing


#### Things that the Relational Model can't represent

- Non-flat data
    - array data
    - multi-part data

```json
{ "name": "Dan", "phone": ["555-123-4567", "555-987-6543"] }
```

```json
{ "name": { "fname": "Dan", "lname": "Suciu" }, "phone": "555-123-4567" }
```


#### How do we represent foreign keys in one big file?

| PName | Date | Product |
|---|---|---|
| Dan | 1997 | Furby |
| Alvin | 2000 | Furby |
| Alvin | 2012 | Magic8 |

```json
{
  "person": [
    {
      "name": "Dan", "phone": "555-123-4567",
      "orders": [ { "date": 1997, "product": "Furby" } ]
    },
    {
      "name": "Alvin", "phone": "555-234-5678",
      "orders": [
        { "date": 2000, "product": "Furby" },
        { "date": 2012, "product": "Magic8" }
      ]
    },
    {
      "name": "Magda", "phone": "555-345-6789",
      "orders": []
    }
  ]
}
```

- Precomputed [[JOINs|equijoin]]


#### Is this many-to-many relationship easily convertible to JSON?

| ProdName | Price |
|---|---|
| Furby | 9.99 |
| Magic8 | 15.99 |
| Tomagachi | 18.99 |

- Nest the data? Person → Orders → Product
    - we might miss some products!
    - & product data will be duplicated!
- Nest the data? Product → Orders → Person
    - we might miss some people!
    - & people data will be duplicated!
- Convert each table to a separate array/document?
    - we wanted to avoid joining in the first place!


#### Big Ideas

- Semi-structured data is parsed
    - data model flexibility
    - potentially lots of redundancy
- Semi-structured data expresses unique patterns
    - collection/multi-part data
    - precompute joins
- Semi-structured data has limits
    - relies on relational-like patterns in some situations
