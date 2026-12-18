"""Render the Data Analytics film using the same particle transitions as the S&OP film."""
from functools import partial
import numpy as np
from render_sop_study import ROOT, N, bars, cloud, grid, groups, render, scene

timeline = []
add = partial(scene, timeline=timeline)
series = [4, 6, 5, 8, 10, 9, 12, 13, 11, 16, 15, 21]
dashboard = bars(208, 320, series, 46)
add(0, "Dashboard / sales", "A dashboard shows how sales moved.", bars(208, 320, [2, 3, 2, 4], 46), mode="gray")
add(.8, "Dashboard / sales", "A dashboard shows how sales moved.", dashboard, mode="gray")
add(2.7, "Dashboard / sales", "Revenue rose. What drove the change?", dashboard, [(712,133,"+12%","ma")], "gray")
drivers = grid(605, 168, [13, 10, 7, 4], 9, 35)
split = bars(120, 312, series[:-1], 27) + drivers
driver_labels = [(585, 168+i*35, label, "ra") for i,label in enumerate(["Volume","Price","Mix","Returns"])]
add(4.5, "Drivers / contribution", "I break the change into its drivers.", split, driver_labels)
systems = ["Storefront", "ERP", "Accounting", "Inventory", "CRM", "Marketplaces", "Advertising"]
for i,name in enumerate(systems):
    # Successive systems build one concentric point field.
    count = 70+i*55
    arriving = cloud(462, 218, 34+i*10, count)
    remainder = np.array(bars(164, 307, series[:max(1,7-i)], 21))
    add(9.4+i*1.04, "Data sources / integration", f"I connect the {name.lower()} data.", np.vstack([arriving,remainder]))
whole = cloud(480,207,103,N)
add(17, "Integrated model", "Every system contributes to the same model.", whole)
add(20, "Business view", "I can follow a decision across the business.", cloud(480,207,115,N))
add(23.3, "Adding a source", "A new feed extends the existing model.", groups([(388,207,94,365),(692,207,37,85)]))
add(25.7, "Shared definitions", "The new figures are ready for every team.", whole)
add(27.9, "Team views", "Each team reads the same underlying figures.", groups([(270+i%3*210,145+i//3*139,44,75) for i in range(6)]),
    [(270+i%3*210,209+i//3*139,label,"ma") for i,label in enumerate(["Finance","Sales","Inventory","Marketing","Operations","Planning"])])
add(32.3, "Profit and loss", "I compare margin across channels.", grid(300,153,[39,32,22,12],10,34))
add(34.0, "Stock visibility", "I track stock by location.", groups([(320+i%3*159,164+i//3*105,25+i%3*7,75) for i in range(6)]))
add(35.6, "Customer segments", "I group customers by buying behaviour.", groups([(300,208,52,120),(445,158,27,58),(548,236,65,163),(702,179,46,109)]))
joined = groups([(330,208,66,205),(630,208,66,205)])
cross = grid(461,205,[7],6,6)+grid(479,187,[1]*7,6,6)
add(37.1, "Customer history", "I connect store purchases with CRM records.", np.vstack([joined,cross]), [(330,299,"Point of sale","ma"),(630,299,"CRM","ma")])
add(38.8, "Plan versus actual", "I compare each channel with its budget.", bars(279,314,[10,13,12,15,15,14,18,20,19,22],45))
add(40.3, "Automated reports", "I automate recurring performance reports.", grid(235,153,[24,21,17,23,16],12,26)+bars(591,293,[3,5,7,9,11],24))
add(41.8, "AI context", "An assistant draws on the same measures.", groups([(241+i*160,209,45,112) for i in range(4)]))
add(43.1, "Choose a tool", "I start with the tools your team already uses.", groups([(278,214,46,115),(550,208,87,335)]),[(278,296,"Existing tool","ma")])
add(46.2, "Build a tool", "I build the missing view when the tools fall short.", np.vstack([groups([(209,215,34,85),(452,206,70,220)]),bars(645,268,[4,6,8,10,13],21)]))
add(49.3, "Delivery cost", "I weigh build time, running cost and maintenance.", bars(293,301,[16,12,10,8,7,5],71))
add(52.4, "Build or buy", "I choose the approach your team can maintain.", whole)
angle=np.linspace(0,2*np.pi,N,endpoint=False)
r=np.sqrt(((np.arange(N)*137)%N+.5)/N)
heart=np.column_stack((480+r*6.8*16*np.sin(angle)**3,209-r*6.8*(13*np.cos(angle)-5*np.cos(2*angle)-2*np.cos(3*angle)-np.cos(4*angle))))
add(54.2, "Build or buy", "A useful tool earns its place in everyday work.", heart, mode="green")
add(58.8, "Across teams", "One model supports many decisions.", groups([(221+x*104,144+y*66,18,24) for y in range(3) for x in range(6)]))
add(63.6, "Connected decisions", "", cloud(480,207,20,N), mode="green")
mark=groups([(463,191,16,112),(497,191,16,112),(463,225,16,113),(497,225,16,113)])
add(65.8, "Analytics", "", mark, mode="green")
add(68.1, "Anala Abhilash", "Data analytics", mark, mode="green")

if __name__ == "__main__":
    render(timeline, 70.5, ROOT/"public"/"analytics", "analytics-1080p60.mp4",
           "analytics.webp", "DATA ANALYTICS   /   MODEL STUDY", 30, None)
