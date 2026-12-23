/* =========================================
   Application Configuration
========================================= */

export const CONFIG = {

    host: {
        deviceModel: "Dell Precision 5690",
        os: {
            name: "Windows 11",
            version: "26H2",
            build: "10.0.26300.9711"
        },
        cpu: {
            name: "Intel Core Ultra 7 165H",
            frequencyMhz: 3800,
            cores: 16,
            logicalProcessors: 22
        },
        memory: {
            capacityGB: 32
        },
        gpu: {
            "name": "NVIDIA RTX 1000 Ada Generation Laptop GPU",
            "dedicatedMemoryGB": 6,
            "sharedMemoryGB": 17.9,
            "driver": "NVIDIA 596.71"
        }
    },

    // Startup default for the workspace Current Experiment selector.
    // Question execution consumes the shared selected context, not this value directly.
    execution: {
        externalExperiment: {
            id: "journey-baseline",
            version: 4
        }
    }

};
