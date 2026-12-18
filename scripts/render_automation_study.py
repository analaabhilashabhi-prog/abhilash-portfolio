"""Render the automation walkthrough in the portfolio's dot palette."""
from functools import partial
import numpy as np
from render_sop_study import ROOT, N, cloud, grid, groups, render, scene

timeline = []
add = partial(scene, timeline=timeline)
mail = grid(182, 150, [15, 11, 13, 7, 10, 5], 10, 25)
sheet = grid(448, 150, [23]*9, 12, 17)
add(0, "Order entry", "An order arrives by email.", mail, mode="gray")
add(.6, "Order entry", "Someone enters the same order again.", mail + sheet,
    [(182,114,"Order email","la"), (448,114,"Order sheet","la")], "gray")
rng = np.random.default_rng(21)
dirty = np.array(grid(316,120,[26]*13,13,14),dtype=float)
dirty[::3] += rng.uniform(-9,9,size=dirty[::3].shape)
add(4.1, "Spreadsheet cleanup", "Inconsistent entries need another pass.", dirty, mode="gray")
ledger = grid(210,135,[18,14,20,15,12,16],10,28) + grid(532,135,[15,20,12,18,14,16],10,28)
labels = [(210,98,"Payments","la"),(532,98,"Invoices","la")]
add(8, "Invoice matching", "Which payments belong to which invoices?", ledger, labels, "gray")
for i in range(3):
    add(9.3+i*.85,"Invoice matching","Each match takes another check.",ledger,
        labels+[(756,135+j*28,"OK","la") for j in range(i+1)],"gray")
add(12, "Manual work", "Your team can hand off these checks.", ledger, mode="gray")
add(16, "Workflow design", "I turn repeatable checks into rules.", ledger, labels)
add(18.6, "Workflow design", "The rules run together in one workflow.", cloud(480,210,104,N))
angles=np.arange(7)*2*np.pi/7
agents=groups([(480,212,40,100)]+[(480+148*np.cos(a),212+99*np.sin(a),19,50) for a in angles])
add(20.5, "Customer agents", "Agents identify what a customer needs.", agents)
add(22.9, "Customer agents", "I route each request to the right workflow.",grid(370,143,[32,32,18,18,6,6],10,17),
    [(340,152,"Exchange","ra"),(340,189,"Return","ra"),(340,224,"Refund","ra")])
nodes=groups([(174+i*153,207,42,90) for i in range(5)])
systems=[(174+i*153,279,n,"ma") for i,n in enumerate(["Store","Warehouse","Carrier","Billing","Customer"])]
add(25,"System integration","I connect each step in the order journey.",nodes,systems)
for t,status in [(26.8,"Delayed"),(28,"Retrying"),(29,"Synced")]:
    add(t,"Monitoring","A failed sync is flagged and retried.",nodes,systems+[(480,104,status,"ma")])
columns=sum((grid(178+i*153,152,[10,8,11,7,9,6],9,23) for i in range(4)),[])
logistics=[(222+i*153,322,n,"ma") for i,n in enumerate(["Order","Allocation","Dispatch","Receipt"])]
add(30,"Logistics agents","An order becomes a shipment with a paper trail.",columns,logistics)
add(32.4,"Logistics agents","Exceptions go to a person for approval.",columns,logistics+[(570,106,"Approval requested","ma")])
add(34.5,"Accounting agents","I reconcile invoices against bank entries.",ledger,labels)
merged=grid(354,135,[26,19,24,15,20,17],10,28)
add(36.1,"Reconciliation","Matched entries flow into one ledger.",merged)
add(37.7,"Reconciliation","The ledger balances.",merged,[(480,95,"Reconciled","ma")], "green")
add(39.2,"Time saved","Your team gets that time back.",cloud(480,211,124,N))
add(44,"Time saved","",cloud(710,310,12,N))
tiles=[]
for y in range(5):
    for x in range(7):
        if y in (1,2,3) and x in (2,3,4): continue
        tiles.extend(grid(125+x*109+rng.integers(-12,13),95+y*56+rng.integers(-10,11),[5,5,5],7,7))
add(45.2,"Across teams","",tiles,[(480,215,"More time for customers","ma")])
add(48,"Across teams","",tiles,[(480,215,"More room to grow","ma")])
add(49.6,"Automation","",cloud(480,212,8,N))
add(51,"Automation","",groups([(458,192,24,225),(500,233,24,225)]),"","green")
mark=groups([(438,218,18,140),(480,204,24,170),(523,218,18,140)])
add(53,"Anala Abhilash","Automation",mark,mode="green")

if __name__ == "__main__":
    render(timeline,56+19/30,ROOT/"public"/"automation","automation-1080p60.mp4",
           "automation.webp","AUTOMATION   /   WORKFLOW STUDY",27,37.7)
