---
order: 24
---


## Threading

#### Threads

Threads are like lightweight processes
- They execute concurrently like processes
	- Multiple threads can run simultaneously on multiple CPUs/cores
- Unlike processes, threads cohabitate the same [[Memory, Data, Parameters#Processes and Virtual Memory|address space]]
	- Threads within a process see the same [[Structs, Heap#Heap-allocated Memory|heap]] and globals and can communicate with each other through variables and memory
	- Each thread has its own stack


#### Single-Threaded Address Spaces

Before creating a thread
- One thread of execution running in the address space
	- One program counter, stack, stack pointer

![[file-20261202180400818.png]]

#### Multi-threaded Address Spaces

After creating a thread
- Two threads of execution running in the address space
	- Original thread (parent) and new thread (child)
	- New stack created for child thread
	- Child thread has its own values of the program counter and stack pointer
- Both threads share the other segments (code, heap, globals)
	- can cooperatively modify shared data

![[file-20261202180414280.png]]


#### POSIX Threads

The POSIX APIs for dealing with threads
- Declared in `pthread.h`
- To enable support for multithreading, must include `-pthread` flag when compiling and linking with `gcc` command
	- `gcc –g –Wall –std=c17 –pthread –o main main.c`


#### Creating and Terminating Threads

```
int pthread_create(
	pthread_t* thread,
	const pthread_attr_t* attr,
	void* (*start_routine)(void*),
	void* arg);
```
- Creates a new thread into `*thread`, with attributes `*attr` (NULL for defaults)
- Returns 0 on success or error number (can check against error constants)
- The new thread runs start_routine

```
void pthread_exit(void* retval);
```
- Equivalent of `exit(retval)`; for a thread instead of a process
- The thread will automatically exit once it returns from `start_routine()`


#### What To Do After Forking Threads

```
int pthread_join(pthread_t thread, void** retval);
```
- Waits for the thread specified by thread to terminate
- The thread equivalent of `waitpid()`
- The exit status of the terminated thread is placed in `**retval`

```
int pthread_detach(pthread_t thread);
```
- Mark thread specified by `thread` as detached – it will clean up its resources as soon as it terminates


#### Concurrent Server with Threads

A single process handles all of the connections, but a parent thread dispatches (creates) a new thread to handle each connection
- The child thread handles the new connection and then exits when the connection terminates


#### Multithreaded Server

![[file-20261202181321099.png]]


#### Why Concurrent Threads

Advantages
- Almost as simple to code as sequential
	- most of the code is identical
- Concurrent execution with good CPU and network utilization
	- Some overhead, but less than processes
- Shared-memory communication is possible

Disadvantages
- Synchronization is complicated
- Shared fate within a process
	- One “rogue” thread corrupting shared data structures can hurt you badly


#### Data Races

Two memory accesses form a data race if different threads access the same location, and at least one is a write, and they occur one after another
- Means that the result of a program can vary depending on chance (which thread ran first?)



## Thread synchronization

#### Synchronization

Synchronization is the act of preventing two (or more) concurrently running threads from interfering with each other when operating on shared data
- Need some mechanism to coordinate the threads
- Many different coordination mechanisms have been invented

Goals of synchronization:
- Liveness – ability to execute in a timely manner
- Safety – avoid unintended interactions with shared data structures


#### Lock Synchronization

Use a “Lock” to grant access to a critical section so that only one thread can operate there at a time


#### pthreads and Locks

Another term for a lock is a **mutex** ("mutual exclusion")
  - `pthread.h` defines datatype `pthread_mutex_t`

`int pthread_mutex_init(pthread_mutex_t* mutex, const pthread_mutexattr_t* attr);`
  - Initializes a mutex with specified attributes
`int pthread_mutex_lock(pthread_mutex_t* mutex);`
  - Acquire the lock – blocks if already locked
`int pthread_mutex_unlock(pthread_mutex_t* mutex);`
  - Releases the lock
`int pthread_mutex_destroy(pthread_mutex_t* mutex);`
  - "Uninitializes" a mutex – clean up when done
