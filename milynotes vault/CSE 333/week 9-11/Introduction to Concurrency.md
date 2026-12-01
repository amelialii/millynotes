---
order: 23
---

## From Query Processing to a Search Server

#### Search Engine Architecture

![[file-20261130134251798.png|448]]


#### Sequential

Advantages:
- Super(?) simple to build/write

Disadvantages:
- Incredibly poor performance
	- One slow client will cause all others to block
	- Poor utilization of resources (CPU, network, disk)



## Concurrency and Concurrency Methods

#### Concurrency

Concurrency != parallelism
- Concurrency is working on multiple tasks with overlapping execution times
- Parallelism is executing multiple CPU instructions simultaneously


#### A Concurrent Implementation

Use multiple “workers”
- As a query arrives, create a new worker to handle it
	- The worker reads the query from the network, issues read requests against files, assembles results and writes to the network
	- The worker alternates between consuming CPU cycles and blocking on I/O
- The OS context switches between workers
	- While one is blocked on I/O, another can use the CPU
	- Multiple workers’ I/O requests can be issued at once


#### Worker Option 1: Processes

Processes can use fork to “clone” itself
- These two processes have a parent-child relationship
- Work almost entirely independent of each other

The major components of a process are:
- An [[Memory, Data, Parameters#Processes and Virtual Memory|address space]] to hold data and instructions
- Open resources such as [[Sockets, DNS#File Descriptor Table|file descriptors]]
- Current state of execution
	- Includes values of registers (including program counter and stack pointer) and parts of memory

Advantages:
- Processes are isolated from one another
	- No shared memory between processes
	- If one crashes, the other processes keep going
- No need for language support (OS provides fork)
Disadvantages:
- A lot of overhead during creation and context switching
- Cannot easily share memory between processes
	- Typically must communicate through the file system
	- e.g., POSIX pipe/FIFO: one way data stream between two processes


#### Worker Option 2: Threads

From within a process, we can separate out the concept of a “thread of execution”
- Processes are the containers that hold shared resources and attributes
	- e.g., address space, file descriptors, security attributes
- Threads are independent, sequential execution streams (units of scheduling) within a process
	- e.g., stack, stack pointer, program counter, registers

![[file-20261130140032235.png|516]]


#### Execution Timeline: Multi-threaded Search Engine

Only one thread uses any specific resource at a time

![[file-20261130140221594.png|457]]

Advantages:
- You (mostly) write sequential-looking code
- Less overhead than processes during creation and context switching 
- Threads can run in parallel if you have multiple CPUs/cores

Disadvantages:
- If threads share data, you need locks or other synchronization
	- Very bug-prone and difficult to debug
- Threads can introduce overhead 
	- Lock contention, context switch overhead, and other issues
- Need language support for threads
