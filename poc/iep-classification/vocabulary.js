const vocabulary = {
  "functionalAreas": [
    {
      "title": "Foundations & application model",
      "branches": [
        {
          "label": "Purpose & concepts",
          "terms": [
            "Workbench purpose",
            "Capability",
            "Experimenter and laboratory roles",
            "Structured output",
            "Foundational principles"
          ]
        },
        {
          "label": "Conceptual object model",
          "terms": [
            "Grain",
            "Grain declaration",
            "Identity",
            "Ownership",
            "Composition",
            "Relationships",
            "Application–graph correspondence"
          ]
        },
        {
          "label": "Change over time",
          "terms": [
            "Lifecycle and state",
            "Revision identity",
            "Definition version",
            "Content hash",
            "Semantic Delta",
            "Provenance and lineage"
          ]
        }
      ]
    },
    {
      "title": "Navigation & interaction",
      "branches": [
        {
          "label": "Finding your way",
          "terms": [
            "Opening screen",
            "Activity log",
            "Working context",
            "Breadcrumb",
            "Chevron menus",
            "Workbench Address",
            "Autocomplete",
            "Logical path resolution",
            "Deep links"
          ]
        },
        {
          "label": "Working with views",
          "terms": [
            "Collections",
            "Selection and filtering",
            "Search",
            "Workspace layout",
            "Unsaved changes",
            "Multiple windows",
            "Notifications"
          ]
        },
        {
          "label": "User experience",
          "terms": [
            "Discoverability",
            "Visual design",
            "Responsive layout",
            "Keyboard interaction",
            "Accessibility",
            "Error messages"
          ]
        }
      ]
    },
    {
      "title": "Domains & Assets",
      "branches": [
        {
          "label": "Domain Registry",
          "terms": [
            "Domain identity",
            "Purpose and scope",
            "Boundaries and context",
            "Activation and deactivation",
            "Deletion safeguards"
          ]
        },
        {
          "label": "Asset workspace",
          "terms": [
            "Asset Type Registry",
            "Asset collections",
            "Revision editor",
            "Drafts and sealing",
            "Asset dependencies",
            "Impact analysis"
          ]
        },
        {
          "label": "Library & reuse",
          "terms": [
            "Library publication",
            "Acquisition and adoption",
            "Import and export",
            "Cloning",
            "References",
            "Release Package",
            "Domain Package",
            "Package manifest"
          ]
        }
      ]
    },
    {
      "title": "Interpretation & structured output",
      "branches": [
        {
          "label": "Meaning",
          "terms": [
            "Ontology",
            "Semantics",
            "Taxonomy",
            "Terms and synonyms",
            "Taxonomy retrieval",
            "Ambiguity and inference"
          ]
        },
        {
          "label": "Rules & instruction",
          "terms": [
            "Standards",
            "Policy",
            "Guidance",
            "Examples",
            "Reference context"
          ]
        },
        {
          "label": "Output contract",
          "terms": [
            "Schema",
            "JSON properties",
            "Types and constraints",
            "Required and null values",
            "Enumerations",
            "Schema validation"
          ]
        },
        {
          "label": "Schema Editor",
          "terms": [
            "Interactive construction",
            "Nested objects and arrays",
            "Local references",
            "Schema-driven editing",
            "Proposal review"
          ]
        },
        {
          "label": "Interpretation cases",
          "terms": [
            "Text-bounded extraction",
            "Temporal reference clock",
            "Temporal handoff",
            "Journey interpretation",
            "Confidence and clarification"
          ]
        }
      ]
    },
    {
      "title": "Experiment design & populations",
      "branches": [
        {
          "label": "Experimental frame",
          "terms": [
            "Experiment definition",
            "Stimulus",
            "Subject",
            "Response",
            "Asset roles",
            "Revision pinning",
            "Sealed conditions"
          ]
        },
        {
          "label": "Texts & corpora",
          "terms": [
            "Text revisions",
            "Question corpus",
            "Corpus roles",
            "Population membership",
            "Baselines",
            "Resilience cases",
            "Application Support Envelope"
          ]
        },
        {
          "label": "Experimental validity",
          "terms": [
            "Isolation",
            "Controlled comparison",
            "Eligibility",
            "De-duplication",
            "Reproducibility",
            "Experiment portability"
          ]
        }
      ]
    },
    {
      "title": "Laboratory & execution",
      "branches": [
        {
          "label": "Laboratory",
          "terms": [
            "Independent Laboratory",
            "Laboratory Table",
            "Instrument arrangement",
            "Observers",
            "Researcher controls"
          ]
        },
        {
          "label": "Execution lifecycle",
          "terms": [
            "Execution",
            "Batch management",
            "Progress tracking",
            "Pause and resume",
            "Stop and cancellation",
            "Retries",
            "Recovery and restart"
          ]
        },
        {
          "label": "Capture",
          "terms": [
            "Execution records",
            "Raw responses",
            "Operational failures",
            "Timing and resource measures",
            "Trace capture",
            "Replay inputs"
          ]
        }
      ]
    },
    {
      "title": "Models & providers",
      "branches": [
        {
          "label": "Provider integration",
          "terms": [
            "LLM client",
            "Ollama",
            "Provider connections",
            "Model selection",
            "Model configuration"
          ]
        },
        {
          "label": "Request composition",
          "terms": [
            "Prompt assembly",
            "Static context",
            "Runtime context",
            "Structured response modes",
            "External requests"
          ]
        },
        {
          "label": "Response processing",
          "terms": [
            "Parsing",
            "Model thinking",
            "Tokenisation",
            "Context limits",
            "Latency",
            "Model variability"
          ]
        }
      ]
    },
    {
      "title": "Evaluation & quality",
      "branches": [
        {
          "label": "Test design",
          "terms": [
            "Test Strategy",
            "Unit Tests",
            "Expressions",
            "Evaluators",
            "Groups",
            "Test revisions"
          ]
        },
        {
          "label": "Evaluation",
          "terms": [
            "Evidence population",
            "Unit Test Evaluation",
            "Observations",
            "Evaluation state",
            "Verdicts",
            "Evaluation retries"
          ]
        },
        {
          "label": "Result quality",
          "terms": [
            "Validation findings",
            "Interpretation status",
            "Semantic correctness",
            "Correction and repair",
            "Instructor",
            "Measurement guardrails"
          ]
        }
      ]
    },
    {
      "title": "Analysis & instruments",
      "branches": [
        {
          "label": "Analysis workspace",
          "terms": [
            "Analysis runs",
            "Instrument independence",
            "Instrument reach",
            "Deterministic and probabilistic instruments",
            "Comparison basis"
          ]
        },
        {
          "label": "Instrument results",
          "terms": [
            "Properties",
            "Outcomes",
            "Findings",
            "Issues",
            "Interventions",
            "Proposals"
          ]
        },
        {
          "label": "Evidence inspection",
          "terms": [
            "Schema Evidence Map",
            "Validation failure comparison",
            "Issue groups",
            "HIT and FIND",
            "Pattern synthesis",
            "Disposition",
            "Inspection views",
            "Evidence links"
          ]
        },
        {
          "label": "Presentation",
          "terms": [
            "Visualisation",
            "Sankey diagrams",
            "Batch reports",
            "Aggregates and denominators",
            "Compact instruments",
            "Rendering fidelity"
          ]
        }
      ]
    },
    {
      "title": "Knowledge Backbone & assistance",
      "branches": [
        {
          "label": "Workbench Knowledge Backbone",
          "terms": [
            "Knowledge acquisition",
            "Qualification and authority",
            "Knowledge delivery",
            "Freshness and scope",
            "Snapshots and subscriptions",
            "Knowledge at the point of use"
          ]
        },
        {
          "label": "Assistance",
          "terms": [
            "Contextual Help",
            "Contextual Insights",
            "Design Buddy",
            "Ada",
            "Free Text Query Aid"
          ]
        },
        {
          "label": "Improving the tools",
          "terms": [
            "Tool experiments",
            "Reflexive improvement",
            "Recursive self-improvement",
            "Tool isolation",
            "Held-out cases",
            "Tool releases",
            "Reversion"
          ]
        }
      ]
    },
    {
      "title": "Scripting & automation",
      "branches": [
        {
          "label": "LabScript",
          "terms": [
            "Scripting engine",
            "Language and verbs",
            "WITH scope",
            "Address binding",
            "Intent and target resolution"
          ]
        },
        {
          "label": "Invocation",
          "terms": [
            "Caller independence",
            "Dispatch",
            "Permissions and authority",
            "Approval timing",
            "Pause ownership",
            "Execution trace"
          ]
        },
        {
          "label": "Automation",
          "terms": [
            "Repeatable workflows",
            "Monitoring and observation",
            "Change detection",
            "Background alerts"
          ]
        }
      ]
    },
    {
      "title": "Graph & storage",
      "branches": [
        {
          "label": "Neo4j",
          "terms": [
            "Connections and drivers",
            "Bolt",
            "Cypher",
            "Queries and read models",
            "Graph inspection"
          ]
        },
        {
          "label": "Graph schema",
          "terms": [
            "Nodes and relationships",
            "Constraints",
            "Graph metadata",
            "Migration manifest",
            "Applied version",
            "Readiness checks"
          ]
        },
        {
          "label": "Persistence",
          "terms": [
            "Repositories",
            "Save and reload",
            "Transactions",
            "Referential integrity",
            "ETags and conflicts",
            "Consistency and recovery"
          ]
        }
      ]
    },
    {
      "title": "Project knowledge & documentation",
      "branches": [
        {
          "label": "Project knowledge architecture",
          "terms": [
            "Knowledge families",
            "Document authority",
            "Audience and learning journeys",
            "Curated routes",
            "Document boundaries"
          ]
        },
        {
          "label": "Documentation",
          "terms": [
            "README",
            "Installation guide",
            "User guides",
            "Developer guides",
            "Glossary and terminology",
            "Research records",
            "Engineering notebooks"
          ]
        },
        {
          "label": "Reading & listening",
          "terms": [
            "Documentation catalogue",
            "Document search",
            "Markdown rendering",
            "Diagrams",
            "Narration",
            "Voice assignment",
            "Transcripts and passage navigation"
          ]
        }
      ]
    },
    {
      "title": "Information Exchange Protocol",
      "branches": [
        {
          "label": "Work Items",
          "terms": [
            "Work Item identity",
            "Originator and sequence",
            "Handoff numbering",
            "Contribution history",
            "Payloads",
            "Parent and successor links"
          ]
        },
        {
          "label": "Queues & records",
          "terms": [
            "Publication",
            "Receipt",
            "Withdrawal",
            "Promotion",
            "Working area",
            "Closure",
            "Message registers",
            "Recovery guarantees"
          ]
        },
        {
          "label": "IEP Message Map",
          "terms": [
            "Snapshot generation",
            "Team desks",
            "Route counters",
            "Member selection",
            "Semantic Filters",
            "Classification vocabulary",
            "Action guidance"
          ]
        }
      ]
    },
    {
      "title": "Team & project direction",
      "branches": [
        {
          "label": "Working together",
          "terms": [
            "Team roles",
            "Contributor onboarding",
            "Human–agent collaboration",
            "Stereopsis",
            "Right to Understanding",
            "Independent readings",
            "Discourse"
          ]
        },
        {
          "label": "Research programme",
          "terms": [
            "Research strategy",
            "Investigation backlog",
            "Proofs of Concept",
            "Demonstrator gallery",
            "Research evidence"
          ]
        },
        {
          "label": "Delivery",
          "terms": [
            "Roadmap",
            "Milestones",
            "Priorities",
            "Responsibilities",
            "Dependencies and risks"
          ]
        }
      ]
    },
    {
      "title": "Engineering & operations",
      "branches": [
        {
          "label": "Software architecture",
          "terms": [
            "Module boundaries",
            "Shared components",
            "Application services",
            "A2 to A3 redesign",
            "Compatibility",
            "Software dependencies"
          ]
        },
        {
          "label": "Development environment",
          "terms": [
            "Installation",
            "Local settings",
            "Configuration",
            "Build scripts",
            "Test infrastructure",
            "Fixtures",
            "Source control",
            "Continuous integration"
          ]
        },
        {
          "label": "Operations",
          "terms": [
            "Deployment",
            "Hosting",
            "Performance",
            "Logging",
            "Backup and restore",
            "Security",
            "Privacy",
            "Licensing"
          ]
        }
      ]
    },
    {
      "title": "General business",
      "branches": [
        {
          "label": "People & time",
          "terms": [
            "Calendars and availability",
            "Meetings",
            "Leave and absence",
            "Team news",
            "Learning and events"
          ]
        },
        {
          "label": "Organisation",
          "terms": [
            "Accounts and access",
            "Equipment",
            "Software subscriptions",
            "Suppliers",
            "Costs and expenses",
            "Administrative policy",
            "External contacts"
          ]
        }
      ]
    }
  ],
  "activityTypes": [
    {
      "title": "Enquiry & understanding",
      "branches": [
        {
          "label": "Ask",
          "terms": [
            "Ask a question",
            "Request clarification",
            "Request information",
            "Request an example",
            "Request help"
          ]
        },
        {
          "label": "Explain",
          "terms": [
            "Answer",
            "Clarify",
            "Explain a concept",
            "Demonstrate",
            "Confirm understanding",
            "Correct a misunderstanding"
          ]
        },
        {
          "label": "Discover",
          "terms": [
            "Gather requirements",
            "Elicit user needs",
            "Identify constraints",
            "Define acceptance criteria"
          ]
        }
      ]
    },
    {
      "title": "Research & analysis",
      "branches": [
        {
          "label": "Investigate",
          "terms": [
            "Research",
            "Investigate",
            "Observe",
            "Collect evidence",
            "Reproduce an observation",
            "Conduct an independent reading"
          ]
        },
        {
          "label": "Analyse",
          "terms": [
            "Compare",
            "Interpret evidence",
            "Identify patterns",
            "Diagnose a cause",
            "Assess impact",
            "Assess risk"
          ]
        },
        {
          "label": "Challenge",
          "terms": [
            "Form a hypothesis",
            "Challenge an assumption",
            "Seek counterexamples",
            "Identify uncertainty",
            "Reflect on lessons"
          ]
        }
      ]
    },
    {
      "title": "Architecture & design",
      "branches": [
        {
          "label": "Model",
          "terms": [
            "Define terminology",
            "Model concepts",
            "Specify grain",
            "Classify content",
            "Map relationships"
          ]
        },
        {
          "label": "Architect",
          "terms": [
            "Define boundaries",
            "Allocate responsibility",
            "Design interfaces",
            "Design persistence",
            "Assess trade-offs"
          ]
        },
        {
          "label": "Design",
          "terms": [
            "Propose a solution",
            "Sketch an interaction",
            "Design a workflow",
            "Design an experiment",
            "Prototype",
            "Explore alternatives"
          ]
        }
      ]
    },
    {
      "title": "Implementation & maintenance",
      "branches": [
        {
          "label": "Build",
          "terms": [
            "Implement",
            "Configure",
            "Integrate",
            "Automate",
            "Adapt an A2 capability"
          ]
        },
        {
          "label": "Maintain",
          "terms": [
            "Fix a defect",
            "Refactor",
            "Optimise",
            "Upgrade a dependency",
            "Migrate data",
            "Retire functionality"
          ]
        }
      ]
    },
    {
      "title": "Experimentation & evidence",
      "branches": [
        {
          "label": "Prepare",
          "terms": [
            "Select a corpus",
            "Set a baseline",
            "Pin revisions",
            "Seal conditions"
          ]
        },
        {
          "label": "Run",
          "terms": [
            "Execute an experiment",
            "Monitor a batch",
            "Pause or resume",
            "Stop a run",
            "Capture evidence"
          ]
        },
        {
          "label": "Revisit",
          "terms": [
            "Inspect a trace",
            "Re-evaluate responses",
            "Replay a stage",
            "Run a controlled variant",
            "Replicate a result"
          ]
        }
      ]
    },
    {
      "title": "Testing & assurance",
      "branches": [
        {
          "label": "Test",
          "terms": [
            "Plan tests",
            "Write tests",
            "Run tests",
            "Test regressions",
            "Test usability",
            "Test accessibility",
            "Test recovery"
          ]
        },
        {
          "label": "Verify",
          "terms": [
            "Verify a requirement",
            "Validate an interpretation",
            "Check data integrity",
            "Check reproducibility",
            "Assess coverage",
            "Record a verdict"
          ]
        }
      ]
    },
    {
      "title": "Review & decisions",
      "branches": [
        {
          "label": "Review",
          "terms": [
            "Request review",
            "Review work",
            "Provide feedback",
            "Request changes",
            "Evaluate suitability",
            "Reconcile findings"
          ]
        },
        {
          "label": "Decide",
          "terms": [
            "Seek approval",
            "Approve",
            "Decline",
            "Defer",
            "Record a decision",
            "Record dissent",
            "Reopen a decision"
          ]
        }
      ]
    },
    {
      "title": "Knowledge sharing & documentation",
      "branches": [
        {
          "label": "Communication",
          "terms": [
            "Share knowledge",
            "Send a reference",
            "Share a file",
            "Report findings",
            "Present a demonstration",
            "Teach or mentor"
          ]
        },
        {
          "label": "Document",
          "terms": [
            "Draft documentation",
            "Edit",
            "Proofread",
            "Index or cross-link",
            "Publish guidance",
            "Archive a record"
          ]
        }
      ]
    },
    {
      "title": "Planning & coordination",
      "branches": [
        {
          "label": "Plan",
          "terms": [
            "Prioritise",
            "Estimate",
            "Schedule work",
            "Assign responsibility",
            "Volunteer",
            "Agree scope"
          ]
        },
        {
          "label": "Track",
          "terms": [
            "Request a status update",
            "Report progress",
            "Flag a blocker",
            "Escalate",
            "Coordinate dependencies",
            "Follow up",
            "Report completion"
          ]
        }
      ]
    },
    {
      "title": "IEP & collaboration",
      "branches": [
        {
          "label": "Initiate",
          "terms": [
            "Commission work",
            "Prepare a brief",
            "Publish a Work Item",
            "Send supporting context"
          ]
        },
        {
          "label": "Exchange",
          "terms": [
            "Acquire a handoff",
            "Verify a receipt",
            "Withdraw a publication",
            "Promote to working",
            "Update a register",
            "Resolve a discrepancy"
          ]
        },
        {
          "label": "Continue",
          "terms": [
            "Query a brief",
            "Return findings",
            "Reissue work",
            "Link a successor",
            "Close a conversation",
            "Cancel an assignment"
          ]
        }
      ]
    },
    {
      "title": "Delivery & support",
      "branches": [
        {
          "label": "Source control",
          "terms": [
            "Synchronise a checkout",
            "Create a branch",
            "Commit",
            "Open a pull request",
            "Resolve a conflict",
            "Merge"
          ]
        },
        {
          "label": "Release",
          "terms": [
            "Prepare a release",
            "Deploy",
            "Announce a release",
            "Roll back",
            "Restore a backup"
          ]
        },
        {
          "label": "Support",
          "terms": [
            "Report a problem",
            "Triage",
            "Request access",
            "Grant access",
            "Investigate an incident",
            "Report recovery"
          ]
        }
      ]
    },
    {
      "title": "Everyday correspondence",
      "branches": [
        {
          "label": "Meetings",
          "terms": [
            "Invite",
            "Accept an invitation",
            "Send apologies",
            "Reschedule",
            "Cancel a meeting",
            "Share an agenda",
            "Circulate minutes"
          ]
        },
        {
          "label": "Availability",
          "terms": [
            "Check availability",
            "Notify absence",
            "Arrange cover",
            "Arrange a handover"
          ]
        },
        {
          "label": "Routine mail",
          "terms": [
            "Inform",
            "Forward",
            "Acknowledge",
            "Remind",
            "Introduce someone",
            "Welcome",
            "Thank",
            "Congratulate",
            "Apologise"
          ]
        },
        {
          "label": "Administration",
          "terms": [
            "Request a purchase",
            "Obtain a quote",
            "Submit expenses",
            "Renew a subscription",
            "Confirm arrangements"
          ]
        }
      ]
    }
  ]
};
