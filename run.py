import argparse
import getpass
import os

import uvicorn


def main():
    parser = argparse.ArgumentParser(description="Hardware Lab")
    parser.add_argument("--host", default=os.getenv("HARDWARE_LAB_HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.getenv("HARDWARE_LAB_PORT") or os.getenv("PORT") or 1040))
    parser.add_argument("--admin", metavar="USERNAME", help="Create a content administrator or promote an existing account")
    args = parser.parse_args()
    if args.admin:
        from hardwarelab.server import setup_admin
        setup_admin(args.admin, getpass.getpass("Account password: "))
        return
    uvicorn.run("hardwarelab.server:app", host=args.host, port=args.port)


if __name__ == "__main__":
    main()
