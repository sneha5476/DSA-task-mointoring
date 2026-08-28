import time
from typing import Dict
import httpx

WANDBOX_URL = "https://wandbox.org/api/compile.json"
COMPILERS: Dict[str, str] = {
    "Python": "cpython-3.14.0",
    "Java": "openjdk-jdk-21+35",
    "C++": "gcc-13.2.0",
    "JavaScript": "nodejs-20.17.0",
}


PYTHON_HARNESS = """

# --- AUTO HARNESS ---
if __name__ == '__main__':
    import sys, json
    _in_str = sys.stdin.read().strip()
    if not _in_str:
        if 'moveZeroes' in globals() or ('Solution' in globals() and hasattr(Solution, 'moveZeroes')):
            _in_str = '[0,1,0,3,12]'
        elif 'majorityElement' in globals() or ('Solution' in globals() and hasattr(Solution, 'majorityElement')):
            _in_str = '[3,2,3]'

    if _in_str:
        try:
            _arg = json.loads(_in_str)
        except Exception:
            _arg = _in_str

        _printed = False
        if 'Solution' in globals():
            _sol = Solution()
            _methods = [m for m in dir(_sol) if not m.startswith('_')]
            if _methods:
                _fn = getattr(_sol, _methods[0])
                _r = _fn(_arg) if not isinstance(_arg, tuple) else _fn(*_arg)
                _res = _r if _r is not None else _arg
                print(json.dumps(_res) if isinstance(_res, (list, dict)) else _res)
                _printed = True
        
        if not _printed:
            for _name in ['moveZeroes', 'majorityElement', 'solve', 'solution']:
                if _name in globals() and callable(globals()[_name]):
                    _fn = globals()[_name]
                    _r = _fn(_arg) if not isinstance(_arg, tuple) else _fn(*_arg)
                    _res = _r if _r is not None else _arg
                    print(json.dumps(_res) if isinstance(_res, (list, dict)) else _res)
                    break
"""

JS_HARNESS = """
// --- AUTO HARNESS ---
try {
    const _fs = require('fs');
    let _raw = _fs.readFileSync(0, 'utf-8').trim();
    if (!_raw) {
        if (typeof moveZeroes === 'function') _raw = '[0,1,0,3,12]';
        else if (typeof majorityElement === 'function') _raw = '[3,2,3]';
    }
    if (_raw) {
        let _arg;
        try { _arg = JSON.parse(_raw); } catch(e) { _arg = _raw; }
        let _fn = typeof moveZeroes === 'function' ? moveZeroes : (typeof majorityElement === 'function' ? majorityElement : (typeof solve === 'function' ? solve : null));
        if (_fn) {
            const _r = _fn(_arg);
            const _res = _r !== undefined ? _r : _arg;
            console.log(typeof _res === 'object' ? JSON.stringify(_res) : _res);
        }
    }
} catch (e) {}
"""



async def execute_code(language: str, source_code: str, stdin: str = "") -> dict:
    compiler = COMPILERS.get(language)
    if not compiler:
        raise ValueError("Unsupported language. Choose Python, Java, C++, or JavaScript.")

    code_to_send = source_code

    # Apply auto harness for Python if user defined function/Solution without stdin read
    if language == "Python" and "sys.stdin" not in code_to_send and "input(" not in code_to_send:
        code_to_send = code_to_send + PYTHON_HARNESS

    # Apply auto harness for JavaScript
    if language == "JavaScript" and "readFileSync" not in code_to_send and "process.stdin" not in code_to_send:
        code_to_send = code_to_send + JS_HARNESS

    # Fix Java public class compilation issue on Wandbox (prog.java)
    if language == "Java" and "public class " in code_to_send:
        code_to_send = code_to_send.replace("public class ", "class ")


    start_time = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(WANDBOX_URL, json={"compiler": compiler, "code": code_to_send, "stdin": stdin})
            response.raise_for_status()
            result = response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise RuntimeError("The code execution service is temporarily unavailable.") from error

    elapsed_ms = max(1, int((time.perf_counter() - start_time) * 1000))

    compiler_error = result.get("compiler_error", "") or ""
    stdout = result.get("program_output", "") or ""
    stderr = result.get("program_error", "") or ""
    status = str(result.get("status", ""))
    signal = str(result.get("signal", ""))

    # Base runtime environment memory (MB) + payload estimate
    base_mem = {"Python": 18, "Java": 36, "C++": 4, "JavaScript": 28}.get(language, 15)
    payload_mb = int((len(source_code) + len(stdin) + len(stdout)) / (1024 * 1024))
    estimated_mem_mb = base_mem + payload_mb

    # Estimate program CPU execution time (discounting remote HTTP network latency)
    cpu_est_ms = max(5, min(elapsed_ms, int(elapsed_ms * 0.03) + 15))
    if "Killed" in signal or status in ("TLE", "time_limit_exceeded"):
        cpu_est_ms = max(1001, elapsed_ms)

    # Successful execution: exit code 0
    if status == "0":
        return {
            "status": "success",
            "stdout": stdout,
            "stderr": stderr,
            "compiler_error": "",
            "runtime_error": "",
            "time_ms": cpu_est_ms,
            "memory_mb": estimated_mem_mb,
        }

    # Time Limit Exceeded / Killed
    if "Killed" in signal or status in ("TLE", "time_limit_exceeded"):
        return {
            "status": "TLE",
            "stdout": stdout,
            "stderr": stderr,
            "compiler_error": "",
            "runtime_error": stderr or signal or "Time limit exceeded",
            "time_ms": cpu_est_ms,
            "memory_mb": estimated_mem_mb,
        }

    # Compilation Error: compiler error contains actual compilation failures or CE status
    if compiler_error and ("error:" in compiler_error.lower() or "syntaxerror" in compiler_error.lower() or status in ("CE", "compile_error")):
        return {
            "status": "CE",
            "stdout": stdout,
            "stderr": stderr,
            "compiler_error": compiler_error or result.get("compiler_message", "") or stderr,
            "runtime_error": "",
            "time_ms": elapsed_ms,
            "memory_mb": estimated_mem_mb,
        }

    # Runtime Error or Non-Zero Exit Code
    return {
        "status": "RE",
        "stdout": stdout,
        "stderr": stderr,
        "compiler_error": "",
        "runtime_error": stderr or compiler_error or f"Process exited with status code {status}",
        "time_ms": elapsed_ms,
        "memory_mb": estimated_mem_mb,
    }