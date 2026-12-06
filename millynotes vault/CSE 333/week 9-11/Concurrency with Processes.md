---
order: 25
---

#### Why Concurrent Processes

Advantages
- Processes are isolated from one another
	- No shared memory between processes
	- If one crashes, the other processes keep going
- No need for language support (OS provides fork)

Disadvantages
- Processes are heavyweight
	- Relatively slow to fork
	- Context switching latency is high
- Communication between processes is complicated


#### Process Isolation

A set of mechanisms implemented to protect processes from each other and protect the kernel from user processes
- Processes have separate [[Memory, Data, Parameters#Processes and Virtual Memory|address spaces]]
- Processes have privilege levels to restrict access to resources
- If one process crashes, others will keep running

Inter-Process Communication (IPC) is limited, but possible
- Pipes via pipe()
- Sockets via socketpair()
- Shared Memory via shm_open()


#### Creating New Processes

`pid_t fork()`
- Creates a child process that is an exact clone (except [[Concurrency with Threads#Threads|threads]]) of the current/parent process
- Child process has a separate virtual address space from the parent

`fork()` has peculiar semantics
- The parent invokes `fork()`
- The OS clones the parent
- Both the parent and the child return from fork
	- parent receives child's pid
	- child receives a 0


#### fork() and address spaces

fork causes the OS to clone the address space
- The copies of the memory segments are (nearly) identical
- The new process has copies of the parent’s data, stack-allocated variables, open file descriptors, etc.

![[file-20261205211934509.png|423]]


#### Zombies

When a process terminates, its resources (e.g., its address space) hang around as the process sits in a zombie state
- Process terminates by return from main or calling `exit()`

A zombie process needs to be reaped
- Done automatically when its parent process terminates
- Can be done explicitly by its parent process by calling `wait()` or `waitpid()`, which also returns the status code
- If the parent process terminates before the child becomes a zombie, then init/systemd is responsible for reaping it


#### Main Uses of fork

Fork a child to handle some work
- e.g., server forks to handle a new connection
- e.g., web browser forks to render a new website (for security purposes)
Fork a child that then starts a new program via execv
- e.g., a shell forks and starts the program you want to run
Fork a background (“daemon”) process that runs independently


#### Concurrent Server with Processes

The parent process blocks on `accept()`, waiting for a new client to connect
- When a new connection arrives, the parent calls `fork()` to create a child process
- The child process handles that new connection and `exit()`’s when the connection terminates

How do we avoid zombie processes from consuming all of our memory?
- Option A: Parent calls `wait()` to “reap” children
- Option B: Use a double-fork trick


#### Double-fork Trick

If your parent is already dead, init becomes your parent, and init always collects its children automatically.
Goal is to make the worker process an orphan.

```c
while (1) {
  sock_fd = accept(...);
  pid = fork();
  if (pid == 0) {                 // CHILD
    pid = fork();
    if (pid == 0) {               // GRANDCHILD
      HandleClient(sock_fd, ...); // does the real (long) work
    }
    exit(0);                      // child dies immediately
  } else {                        // PARENT (server)
    close(sock_fd);               // parent doesn't need this connection
  }
}
```



#### Process Concurrency Pseudocode

```c
... // Server set up
while (1) {
  sock_fd = accept();
  pid = fork();
  if (pid == 0) {
    // Child process
    pid = fork();
    if (pid == 0) {
      // Grand-child process
      HandleClient(sock_fd, ...);
    }
    // Clean up resources...
    exit();
  } else {
    // Parent process
    // Wait for child to immediately terminate
    wait();
    close(sock_fd);
  }
}
```
